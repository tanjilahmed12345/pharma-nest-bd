/**
 * Divisions and districts of Bangladesh (64 districts). Kept separate from the
 * upazila data so pricing and delivery code does not pull the large upazila list.
 */
import type { Division, District } from '@/types';

export const divisions: Division[] = [
  { id: 'div-1', name: 'Chattagram', nameBn: 'চট্টগ্রাম' },
  { id: 'div-2', name: 'Rajshahi', nameBn: 'রাজশাহী' },
  { id: 'div-3', name: 'Khulna', nameBn: 'খুলনা' },
  { id: 'div-4', name: 'Barisal', nameBn: 'বরিশাল' },
  { id: 'div-5', name: 'Sylhet', nameBn: 'সিলেট' },
  { id: 'div-6', name: 'Dhaka', nameBn: 'ঢাকা' },
  { id: 'div-7', name: 'Rangpur', nameBn: 'রংপুর' },
  { id: 'div-8', name: 'Mymensingh', nameBn: 'ময়মনসিংহ' },
];

export const districts: District[] = [
  // Chattagram Division (div-1): districts 1-11
  { id: 'dist-1', divisionId: 'div-1', name: 'Comilla', nameBn: 'কুমিল্লা' },
  { id: 'dist-2', divisionId: 'div-1', name: 'Feni', nameBn: 'ফেনী' },
  { id: 'dist-3', divisionId: 'div-1', name: 'Brahmanbaria', nameBn: 'ব্রাহ্মণবাড়িয়া' },
  { id: 'dist-4', divisionId: 'div-1', name: 'Rangamati', nameBn: 'রাঙ্গামাটি' },
  { id: 'dist-5', divisionId: 'div-1', name: 'Noakhali', nameBn: 'নোয়াখালী' },
  { id: 'dist-6', divisionId: 'div-1', name: 'Chandpur', nameBn: 'চাঁদপুর' },
  { id: 'dist-7', divisionId: 'div-1', name: 'Lakshmipur', nameBn: 'লক্ষ্মীপুর' },
  { id: 'dist-8', divisionId: 'div-1', name: 'Chattogram', nameBn: 'চট্টগ্রাম' },
  { id: 'dist-9', divisionId: 'div-1', name: 'Coxsbazar', nameBn: 'কক্সবাজার' },
  { id: 'dist-10', divisionId: 'div-1', name: 'Khagrachhari', nameBn: 'খাগড়াছড়ি' },
  { id: 'dist-11', divisionId: 'div-1', name: 'Bandarban', nameBn: 'বান্দরবান' },
  // Rajshahi Division (div-2): districts 12-19
  { id: 'dist-12', divisionId: 'div-2', name: 'Sirajganj', nameBn: 'সিরাজগঞ্জ' },
  { id: 'dist-13', divisionId: 'div-2', name: 'Pabna', nameBn: 'পাবনা' },
  { id: 'dist-14', divisionId: 'div-2', name: 'Bogura', nameBn: 'বগুড়া' },
  { id: 'dist-15', divisionId: 'div-2', name: 'Rajshahi', nameBn: 'রাজশাহী' },
  { id: 'dist-16', divisionId: 'div-2', name: 'Natore', nameBn: 'নাটোর' },
  { id: 'dist-17', divisionId: 'div-2', name: 'Joypurhat', nameBn: 'জয়পুরহাট' },
  { id: 'dist-18', divisionId: 'div-2', name: 'Chapainawabganj', nameBn: 'চাঁপাইনবাবগঞ্জ' },
  { id: 'dist-19', divisionId: 'div-2', name: 'Naogaon', nameBn: 'নওগাঁ' },
  // Khulna Division (div-3): districts 20-29
  { id: 'dist-20', divisionId: 'div-3', name: 'Jashore', nameBn: 'যশোর' },
  { id: 'dist-21', divisionId: 'div-3', name: 'Satkhira', nameBn: 'সাতক্ষীরা' },
  { id: 'dist-22', divisionId: 'div-3', name: 'Meherpur', nameBn: 'মেহেরপুর' },
  { id: 'dist-23', divisionId: 'div-3', name: 'Narail', nameBn: 'নড়াইল' },
  { id: 'dist-24', divisionId: 'div-3', name: 'Chuadanga', nameBn: 'চুয়াডাঙ্গা' },
  { id: 'dist-25', divisionId: 'div-3', name: 'Kushtia', nameBn: 'কুষ্টিয়া' },
  { id: 'dist-26', divisionId: 'div-3', name: 'Magura', nameBn: 'মাগুরা' },
  { id: 'dist-27', divisionId: 'div-3', name: 'Khulna', nameBn: 'খুলনা' },
  { id: 'dist-28', divisionId: 'div-3', name: 'Bagerhat', nameBn: 'বাগেরহাট' },
  { id: 'dist-29', divisionId: 'div-3', name: 'Jhenaidah', nameBn: 'ঝিনাইদহ' },
  // Barisal Division (div-4): districts 30-35
  { id: 'dist-30', divisionId: 'div-4', name: 'Jhalakathi', nameBn: 'ঝালকাঠি' },
  { id: 'dist-31', divisionId: 'div-4', name: 'Patuakhali', nameBn: 'পটুয়াখালী' },
  { id: 'dist-32', divisionId: 'div-4', name: 'Pirojpur', nameBn: 'পিরোজপুর' },
  { id: 'dist-33', divisionId: 'div-4', name: 'Barisal', nameBn: 'বরিশাল' },
  { id: 'dist-34', divisionId: 'div-4', name: 'Bhola', nameBn: 'ভোলা' },
  { id: 'dist-35', divisionId: 'div-4', name: 'Barguna', nameBn: 'বরগুনা' },
  // Sylhet Division (div-5): districts 36-39
  { id: 'dist-36', divisionId: 'div-5', name: 'Sylhet', nameBn: 'সিলেট' },
  { id: 'dist-37', divisionId: 'div-5', name: 'Moulvibazar', nameBn: 'মৌলভীবাজার' },
  { id: 'dist-38', divisionId: 'div-5', name: 'Habiganj', nameBn: 'হবিগঞ্জ' },
  { id: 'dist-39', divisionId: 'div-5', name: 'Sunamganj', nameBn: 'সুনামগঞ্জ' },
  // Dhaka Division (div-6): districts 40-52
  { id: 'dist-40', divisionId: 'div-6', name: 'Narsingdi', nameBn: 'নরসিংদী' },
  { id: 'dist-41', divisionId: 'div-6', name: 'Gazipur', nameBn: 'গাজীপুর' },
  { id: 'dist-42', divisionId: 'div-6', name: 'Shariatpur', nameBn: 'শরীয়তপুর' },
  { id: 'dist-43', divisionId: 'div-6', name: 'Narayanganj', nameBn: 'নারায়ণগঞ্জ' },
  { id: 'dist-44', divisionId: 'div-6', name: 'Tangail', nameBn: 'টাঙ্গাইল' },
  { id: 'dist-45', divisionId: 'div-6', name: 'Kishoreganj', nameBn: 'কিশোরগঞ্জ' },
  { id: 'dist-46', divisionId: 'div-6', name: 'Manikganj', nameBn: 'মানিকগঞ্জ' },
  { id: 'dist-47', divisionId: 'div-6', name: 'Dhaka', nameBn: 'ঢাকা' },
  { id: 'dist-48', divisionId: 'div-6', name: 'Munshiganj', nameBn: 'মুন্সিগঞ্জ' },
  { id: 'dist-49', divisionId: 'div-6', name: 'Rajbari', nameBn: 'রাজবাড়ী' },
  { id: 'dist-50', divisionId: 'div-6', name: 'Madaripur', nameBn: 'মাদারীপুর' },
  { id: 'dist-51', divisionId: 'div-6', name: 'Gopalganj', nameBn: 'গোপালগঞ্জ' },
  { id: 'dist-52', divisionId: 'div-6', name: 'Faridpur', nameBn: 'ফরিদপুর' },
  // Rangpur Division (div-7): districts 53-60
  { id: 'dist-53', divisionId: 'div-7', name: 'Panchagarh', nameBn: 'পঞ্চগড়' },
  { id: 'dist-54', divisionId: 'div-7', name: 'Dinajpur', nameBn: 'দিনাজপুর' },
  { id: 'dist-55', divisionId: 'div-7', name: 'Lalmonirhat', nameBn: 'লালমনিরহাট' },
  { id: 'dist-56', divisionId: 'div-7', name: 'Nilphamari', nameBn: 'নীলফামারী' },
  { id: 'dist-57', divisionId: 'div-7', name: 'Gaibandha', nameBn: 'গাইবান্ধা' },
  { id: 'dist-58', divisionId: 'div-7', name: 'Thakurgaon', nameBn: 'ঠাকুরগাঁও' },
  { id: 'dist-59', divisionId: 'div-7', name: 'Rangpur', nameBn: 'রংপুর' },
  { id: 'dist-60', divisionId: 'div-7', name: 'Kurigram', nameBn: 'কুড়িগ্রাম' },
  // Mymensingh Division (div-8): districts 61-64
  { id: 'dist-61', divisionId: 'div-8', name: 'Sherpur', nameBn: 'শেরপুর' },
  { id: 'dist-62', divisionId: 'div-8', name: 'Mymensingh', nameBn: 'ময়মনসিংহ' },
  { id: 'dist-63', divisionId: 'div-8', name: 'Jamalpur', nameBn: 'জামালপুর' },
  { id: 'dist-64', divisionId: 'div-8', name: 'Netrokona', nameBn: 'নেত্রকোণা' },
];
