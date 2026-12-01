import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { PrescriptionUploader } from './prescription-uploader';
import type { ProcessFile, ProcessedPage } from './prescription-image';

const ascii = (s: string) => Array.from(s).map((c) => c.charCodeAt(0));
const JPEG = [0xff, 0xd8, 0xff, 0xe0, 0, 0x10, 0x4a, 0x46, 0x49, 0x46, 0, 1];
const PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0x0d];
const PDF = ascii('%PDF-1.7\n%test');
const EXE = [0x4d, 0x5a, 0x90, 0, 3, 0, 0, 0, 4, 0, 0, 0];

let counter = 0;
function makeFile(name: string, header: number[], type: string, size?: number): File {
  const body = new Uint8Array(Math.max(size ?? header.length, header.length));
  body.set(header);
  // lastModified differs per file so the duplicate check treats same-named test files as distinct.
  return new File([body], name, { type, lastModified: ++counter });
}

const processed = (mimeType = 'image/jpeg'): ProcessedPage => ({
  dataUrl: `data:${mimeType};base64,AAAA`,
  mimeType,
  size: 3,
});
const okProcessor: ProcessFile = async (_file, kind) => processed(kind === 'pdf' ? 'application/pdf' : 'image/jpeg');

let urlCounter = 0;
let createSpy: ReturnType<typeof vi.fn>;
let revokeSpy: ReturnType<typeof vi.fn>;

beforeEach(() => {
  urlCounter = 0;
  createSpy = vi.fn(() => `blob:test/${++urlCounter}`);
  revokeSpy = vi.fn();
  Object.defineProperty(URL, 'createObjectURL', { value: createSpy, configurable: true, writable: true });
  Object.defineProperty(URL, 'revokeObjectURL', { value: revokeSpy, configurable: true, writable: true });
});

afterEach(() => {
  vi.restoreAllMocks();
});

const fileInput = () => screen.getByLabelText(/Prescription photos or PDF/) as HTMLInputElement;

function setup(props: Partial<React.ComponentProps<typeof PrescriptionUploader>> = {}) {
  const onSubmit = vi.fn();
  // applyAccept off: the real browser picker can still deliver any file (drag and drop ignores `accept`).
  const user = userEvent.setup({ applyAccept: false });
  const utils = render(<PrescriptionUploader onSubmit={onSubmit} processFile={okProcessor} {...props} />);
  return { user, onSubmit, ...utils };
}

describe('PrescriptionUploader file input accessibility', () => {
  it('uses a real, focusable file input (sr-only, not display:none) reachable by Tab', async () => {
    const { user } = setup();
    const input = fileInput();
    expect(input.type).toBe('file');
    expect(input.multiple).toBe(true);
    expect(input.accept).toBe('image/*,application/pdf');
    expect(input.className).toContain('sr-only');
    expect(input.className).not.toContain('hidden');
    expect(input.tabIndex).not.toBe(-1);

    await user.tab();
    expect(document.activeElement).toBe(input);
  });

  it('draws a focus ring on the drop zone label when the input has keyboard focus', () => {
    setup();
    const label = fileInput().closest('label')!;
    expect(label.className).toContain('has-[input:focus-visible]:outline-2');
  });

  it('offers a "Take photo" button with a capture input, separate from the main input', () => {
    const { container } = setup();
    expect(screen.getByRole('button', { name: 'Take photo' })).toBeTruthy();
    const camera = container.querySelector('input[capture]') as HTMLInputElement;
    expect(camera.getAttribute('capture')).toBe('environment');
    expect(camera.accept).toBe('image/*');
    expect(fileInput().hasAttribute('capture')).toBe(false);
  });
});

describe('PrescriptionUploader selecting files', () => {
  it('adds a selected image: thumbnail via object URL, name, size and page count', async () => {
    const { user } = setup();
    await user.upload(fileInput(), makeFile('rx-front.jpg', JPEG, 'image/jpeg', 2048));

    const row = (await screen.findByText('rx-front.jpg')).closest('li')!;
    const img = within(row).getByRole('img') as HTMLImageElement;
    expect(img.getAttribute('src')).toBe('blob:test/1');
    expect(img.alt).toBe('Preview of rx-front.jpg');
    expect(within(row).getByText('2 KB')).toBeTruthy();
    expect(screen.getAllByText('1 of 4 pages added').length).toBeGreaterThan(0);
  });

  it('shows a PDF icon with name and size instead of a thumbnail', async () => {
    const { user } = setup();
    await user.upload(fileInput(), makeFile('rx.pdf', PDF, 'application/pdf', 1536));

    const row = (await screen.findByText('rx.pdf')).closest('li')!;
    expect(within(row).queryByRole('img')).toBeNull();
    expect(within(row).getByText(/PDF document/)).toBeTruthy();
    expect(within(row).getByText(/2 KB/)).toBeTruthy();
    expect(createSpy).not.toHaveBeenCalled();
  });

  it('supports several pages at once', async () => {
    const { user } = setup();
    await user.upload(fileInput(), [
      makeFile('p1.jpg', JPEG, 'image/jpeg'),
      makeFile('p2.png', PNG, 'image/png'),
    ]);
    expect(await screen.findByText('p2.png')).toBeTruthy();
    expect(screen.getAllByText('2 of 4 pages added').length).toBeGreaterThan(0);
  });

  it('shows a processing state, announces it, and blocks submit until ready', async () => {
    let finish!: (p: ProcessedPage) => void;
    const slow: ProcessFile = () => new Promise((resolve) => (finish = resolve));
    const { user, onSubmit } = setup({ processFile: slow });
    await user.upload(fileInput(), makeFile('slow.jpg', JPEG, 'image/jpeg'));

    expect(await screen.findByText('Processing...')).toBeTruthy();
    expect(screen.getByRole('status').textContent).toBe('Preparing your files...');
    const submit = screen.getByRole('button', { name: 'Upload Prescription' }) as HTMLButtonElement;
    expect(submit.disabled).toBe(true);

    await act(async () => finish(processed()));
    await waitFor(() => expect(screen.queryByText('Processing...')).toBeNull());
    expect(submit.disabled).toBe(false);
    expect(onSubmit).not.toHaveBeenCalled();
  });
});

describe('PrescriptionUploader validation errors', () => {
  it('rejects a file whose bytes are not an allowed type even if it is named .jpg', async () => {
    const { user } = setup();
    await user.upload(fileInput(), makeFile('virus.jpg', EXE, 'image/jpeg'));

    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain('virus.jpg is not a supported file');
    expect(screen.queryByText('1 of 4 pages added')).toBeNull();
    expect(screen.getAllByText('0 of 4 pages added').length).toBeGreaterThan(0);
    expect(createSpy).not.toHaveBeenCalled();
    expect(fileInput().getAttribute('aria-invalid')).toBe('true');
  });

  it('rejects files over 5 MB with a clear message', async () => {
    const { user } = setup();
    await user.upload(fileInput(), makeFile('huge.jpg', JPEG, 'image/jpeg', 5 * 1024 * 1024 + 1));
    expect((await screen.findByRole('alert')).textContent).toContain('huge.jpg is larger than 5 MB');
  });

  it('stops at 4 pages, explains which file was dropped, and disables the input when full', async () => {
    const { user } = setup();
    const five = ['a', 'b', 'c', 'd', 'e'].map((n) => makeFile(`${n}.jpg`, JPEG, 'image/jpeg'));
    await user.upload(fileInput(), five);

    expect((await screen.findByRole('alert')).textContent).toContain('You can add up to 4 pages. e.jpg was not added.');
    expect(screen.getAllByText('4 of 4 pages added').length).toBeGreaterThan(0);
    expect(screen.queryByText('e.jpg')).toBeNull();
    expect(fileInput().disabled).toBe(true);
  });

  it('lists every problem when several files fail', async () => {
    const { user } = setup();
    await user.upload(fileInput(), [
      makeFile('bad.jpg', EXE, 'image/jpeg'),
      new File([], 'empty.jpg', { type: 'image/jpeg', lastModified: ++counter }),
    ]);
    const alert = await screen.findByRole('alert');
    expect(within(alert).getAllByRole('listitem')).toHaveLength(2);
  });

  it('reports files the browser cannot decode and removes them (revoking their preview)', async () => {
    const failing: ProcessFile = async () => {
      throw new Error('decode failed');
    };
    const { user } = setup({ processFile: failing });
    await user.upload(fileInput(), makeFile('broken.jpg', JPEG, 'image/jpeg'));

    expect((await screen.findByRole('alert')).textContent).toContain('broken.jpg could not be read');
    expect(screen.queryByText('broken.jpg', { selector: 'p' })).toBeNull();
    expect(revokeSpy).toHaveBeenCalledWith('blob:test/1');
  });

  it('rejects adding the same file twice', async () => {
    const { user } = setup();
    const f = makeFile('same.jpg', JPEG, 'image/jpeg');
    await user.upload(fileInput(), f);
    await screen.findByText('same.jpg');
    await user.upload(fileInput(), f);
    expect((await screen.findByRole('alert')).textContent).toContain('same.jpg is already added');
    expect(screen.getAllByText('same.jpg')).toHaveLength(1);
  });
});

describe('PrescriptionUploader removing files and object URLs', () => {
  it('removes a file and revokes only its object URL', async () => {
    const { user } = setup();
    await user.upload(fileInput(), [makeFile('one.jpg', JPEG, 'image/jpeg'), makeFile('two.png', PNG, 'image/png')]);
    await screen.findByText('two.png');

    await user.click(screen.getByRole('button', { name: 'Remove one.jpg' }));

    expect(screen.queryByText('one.jpg')).toBeNull();
    expect(screen.getByText('two.png')).toBeTruthy();
    expect(revokeSpy).toHaveBeenCalledTimes(1);
    expect(revokeSpy).toHaveBeenCalledWith('blob:test/1');
    expect(screen.getAllByText('1 of 4 pages added').length).toBeGreaterThan(0);
  });

  it('lets the same file be picked again after removing it', async () => {
    const { user } = setup();
    const f = makeFile('again.jpg', JPEG, 'image/jpeg');
    await user.upload(fileInput(), f);
    await user.click(await screen.findByRole('button', { name: 'Remove again.jpg' }));
    await user.upload(fileInput(), f);
    expect(await screen.findByText('again.jpg')).toBeTruthy();
  });

  it('clears the error list when a file is removed', async () => {
    const { user } = setup();
    await user.upload(fileInput(), [makeFile('ok.jpg', JPEG, 'image/jpeg'), makeFile('bad.jpg', EXE, 'image/jpeg')]);
    await screen.findByRole('alert');
    await user.click(screen.getByRole('button', { name: 'Remove ok.jpg' }));
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('revokes every remaining object URL on unmount', async () => {
    const { user, unmount } = setup();
    await user.upload(fileInput(), [makeFile('a.jpg', JPEG, 'image/jpeg'), makeFile('b.png', PNG, 'image/png')]);
    await screen.findByText('b.png');
    expect(revokeSpy).not.toHaveBeenCalled();

    unmount();

    expect(revokeSpy).toHaveBeenCalledTimes(2);
    expect(revokeSpy).toHaveBeenCalledWith('blob:test/1');
    expect(revokeSpy).toHaveBeenCalledWith('blob:test/2');
  });
});

describe('PrescriptionUploader drag and drop', () => {
  it('shows a drag-over state and adds dropped files', async () => {
    setup();
    const label = fileInput().closest('label')!;

    fireEvent.dragEnter(label, { dataTransfer: { files: [] } });
    expect(label.getAttribute('data-dragging')).toBe('true');
    expect(screen.getByText('Drop your files here')).toBeTruthy();

    const dropped = makeFile('dropped.jpg', JPEG, 'image/jpeg');
    fireEvent.drop(label, { dataTransfer: { files: [dropped] } });

    expect(await screen.findByText('dropped.jpg')).toBeTruthy();
    expect(label.getAttribute('data-dragging')).toBeNull();
  });

  it('clears the drag-over state when the pointer leaves', () => {
    setup();
    const label = fileInput().closest('label')!;
    fireEvent.dragOver(label, { dataTransfer: { files: [] } });
    expect(label.getAttribute('data-dragging')).toBe('true');
    fireEvent.dragLeave(label, { relatedTarget: document.body });
    expect(label.getAttribute('data-dragging')).toBeNull();
  });
});

describe('PrescriptionUploader form', () => {
  it('requires a file, patient name and consent, announcing each error and focusing the first', async () => {
    const { user, onSubmit } = setup();
    await user.click(screen.getByRole('button', { name: 'Upload Prescription' }));

    const alerts = screen.getAllByRole('alert').map((a) => a.textContent);
    expect(alerts).toContain('Add at least one photo or PDF of your prescription.');
    expect(alerts).toContain("Enter the patient's name.");
    expect(alerts).toContain('Please confirm that this is a valid prescription.');
    expect(document.activeElement).toBe(fileInput());
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('focuses the patient name, then the consent box, as earlier problems are fixed', async () => {
    const { user } = setup();
    await user.upload(fileInput(), makeFile('a.jpg', JPEG, 'image/jpeg'));
    await screen.findByText('a.jpg');

    await user.click(screen.getByRole('button', { name: 'Upload Prescription' }));
    expect(document.activeElement).toBe(screen.getByLabelText(/Patient name/));

    await user.type(screen.getByLabelText(/Patient name/), 'Rahim Uddin');
    await user.click(screen.getByRole('button', { name: 'Upload Prescription' }));
    expect(document.activeElement).toBe(screen.getByRole('checkbox'));
  });

  it('submits all ready pages with the consent given; doctor and notes stay optional', async () => {
    const { user, onSubmit } = setup();
    await user.upload(fileInput(), [makeFile('p1.jpg', JPEG, 'image/jpeg'), makeFile('p2.pdf', PDF, 'application/pdf')]);
    await screen.findByText('p2.pdf');
    await user.type(screen.getByLabelText(/Patient name/), '  Rahim Uddin ');
    await user.click(screen.getByRole('checkbox'));
    await user.click(screen.getByRole('button', { name: 'Upload Prescription' }));

    expect(onSubmit).toHaveBeenCalledTimes(1);
    const data = onSubmit.mock.calls[0][0];
    expect(data.patientName).toBe('Rahim Uddin');
    expect(data.doctorName).toBe('');
    expect(data.notes).toBe('');
    expect(data.issueDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(data.fileName).toBe('p1.jpg');
    // The first page is carried only in `pages`, not duplicated into a second field.
    expect(data).not.toHaveProperty('imageUrl');
    expect(data.pages).toEqual([
      { fileName: 'p1.jpg', mimeType: 'image/jpeg', size: 3, dataUrl: 'data:image/jpeg;base64,AAAA' },
      { fileName: 'p2.pdf', mimeType: 'application/pdf', size: 3, dataUrl: 'data:application/pdf;base64,AAAA' },
    ]);
  });

  it('shows a caller-provided form error (e.g. storage full) in an alert', () => {
    setup({ errors: { form: 'Your browser storage is full.' } });
    expect(screen.getByRole('alert').textContent).toContain('Your browser storage is full.');
  });

  it('shows the loading label and disables the controls while saving', async () => {
    const { user } = setup({ isLoading: true });
    expect(screen.getByRole('button', { name: /Saving your prescription/ })).toBeTruthy();
    expect(fileInput().disabled).toBe(true);
    await user.tab();
  });
});
