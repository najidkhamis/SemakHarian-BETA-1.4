import { ActivityPreset, DailyTask, FamilyProfile, PhotoPreset } from '../types';

export const MAX_CHILDREN = 10;
export const MAX_PARENTS = 2;
export const MAX_TASKS_PER_CHILD = 10;

export const INITIAL_CHILDREN: FamilyProfile[] = [
  { id: 'child-1', name: 'Anak 1', role: 'child' },
];

export const INITIAL_PARENTS: FamilyProfile[] = [
  { id: 'parent-1', name: 'Ibu', role: 'parent' },
  { id: 'parent-2', name: 'Ayah', role: 'parent' },
];

export const REMINDER_OFFSET_OPTIONS: { value: 0 | 10 | 15 | 30; label: string }[] = [
  { value: 0, label: 'Tepat pada waktu' },
  { value: 10, label: '10 minit sebelum' },
  { value: 15, label: '15 minit sebelum' },
  { value: 30, label: '30 minit sebelum' },
];

export const PHOTO_PRESETS: PhotoPreset[] = [
  {
    id: 'nasi-ayam',
    label: 'Makan tengah hari',
    url: '/src/assets/images/nasi_ayam_lunch_1797310050959.jpg',
  },
  {
    id: 'sekolah',
    label: 'Pintu sekolah',
    url: '/src/assets/images/school_entrance_1797310052422.jpg',
  },
  {
    id: 'matematik',
    label: 'Kerja Matematik',
    url: '/src/assets/images/math_homework_1797310050736.jpg',
  },
  {
    id: 'beg-sekolah',
    label: 'Beg sekolah',
    url: '/src/assets/images/school_bag_packed_1797310053652.jpg',
  },
];

export const ACTIVITY_PRESETS: ActivityPreset[] = [
  {
    id: 'preset-school',
    title: 'Sampai di sekolah',
    defaultTime: '7:30 pagi',
    defaultPhotoUrl: '/src/assets/images/school_entrance_1797310052422.jpg',
    defaultNotePlaceholder: 'Dah sampai sekolah dengan selamat.',
  },
  {
    id: 'preset-lunch',
    title: 'Makan tengah hari di rumah',
    defaultTime: '1:30 petang',
    defaultPhotoUrl: '/src/assets/images/nasi_ayam_lunch_1797310050959.jpg',
    defaultNotePlaceholder:
      'Saya dan adik tengah makan nasi ayam yang ibu masak tadi.',
  },
  {
    id: 'preset-math',
    title: 'Siapkan kerja sekolah Matematik',
    defaultTime: '3:30 petang',
    defaultPhotoUrl: '/src/assets/images/math_homework_1797310050736.jpg',
    defaultNotePlaceholder: 'Semua soalan Matematik muka surat 14 dah siap.',
  },
  {
    id: 'preset-room',
    title: 'Kemas bilik & meja belajar',
    defaultTime: '4:30 petang',
    defaultPhotoUrl: '/src/assets/images/school_bag_packed_1797310053652.jpg',
    defaultNotePlaceholder: 'Katil dan meja belajar sudah dikemas rapi.',
  },
  {
    id: 'preset-bag',
    title: 'Kemas beg untuk esok',
    defaultTime: '5:00 petang',
    defaultPhotoUrl: '/src/assets/images/school_bag_packed_1797310053652.jpg',
    defaultNotePlaceholder: 'Buku teks dan botol air sudah disusun dalam beg.',
  },
  {
    id: 'preset-outdoor',
    title: 'Riadah atau main di luar',
    defaultTime: '5:30 petang',
    defaultPhotoUrl: '/src/assets/images/school_entrance_1797310052422.jpg',
    defaultNotePlaceholder: 'Sudah bermain dan beriadah dengan selamat.',
  },
  {
    id: 'preset-shower',
    title: 'Mandi & tukar pakaian bersih',
    defaultTime: '6:30 petang',
    defaultPhotoUrl: '/src/assets/images/school_bag_packed_1797310053652.jpg',
    defaultNotePlaceholder: 'Sudah mandi dan pakai baju bersih.',
  },
  {
    id: 'preset-prayer',
    title: 'Solat & mengaji',
    defaultTime: '7:30 malam',
    defaultPhotoUrl: '/src/assets/images/math_homework_1797310050736.jpg',
    defaultNotePlaceholder: 'Alhamdulillah, sudah selesai solat dan mengaji.',
  },
  {
    id: 'preset-dinner',
    title: 'Makan malam bersama keluarga',
    defaultTime: '8:00 malam',
    defaultPhotoUrl: '/src/assets/images/nasi_ayam_lunch_1797310050959.jpg',
    defaultNotePlaceholder: 'Sudah makan malam dan kemas pinggan.',
  },
  {
    id: 'preset-sleep',
    title: 'Gosok gigi & tidur awal',
    defaultTime: '9:30 malam',
    defaultPhotoUrl: '/src/assets/images/school_bag_packed_1797310053652.jpg',
    defaultNotePlaceholder: 'Sudah gosok gigi dan bersedia untuk tidur.',
  },
];

export function createTemplateTasksForChild(
  childId: string,
  childName: string,
  isFirstChild = false
): DailyTask[] {
  return [
    {
      id: `${childId}-task-school`,
      childId,
      childName,
      title: 'Sampai di sekolah',
      scheduledTime: '7:30 pagi',
      completed: isFirstChild,
      completedAt: isFirstChild ? '7:28 pagi' : undefined,
      completedByName: isFirstChild ? childName : undefined,
      note: isFirstChild ? 'Dah sampai sekolah dengan selamat.' : undefined,
      photoUrl: isFirstChild
        ? '/src/assets/images/school_entrance_1797310052422.jpg'
        : undefined,
      defaultPhotoUrl: '/src/assets/images/school_entrance_1797310052422.jpg',
      defaultNotePlaceholder: 'Dah sampai sekolah dengan selamat.',
      acknowledgedByParent: isFirstChild,
      acknowledgedByName: isFirstChild ? 'Ibu' : undefined,
      reminderEnabled: true,
      reminderOffsetMinutes: 10,
    },
    {
      id: `${childId}-task-lunch`,
      childId,
      childName,
      title: 'Makan tengah hari di rumah',
      scheduledTime: '1:30 petang',
      completed: false,
      defaultPhotoUrl: '/src/assets/images/nasi_ayam_lunch_1797310050959.jpg',
      defaultNotePlaceholder:
        'Saya dan adik tengah makan nasi ayam yang ibu masak tadi.',
      acknowledgedByParent: false,
      reminderEnabled: true,
      reminderOffsetMinutes: 10,
    },
    {
      id: `${childId}-task-math`,
      childId,
      childName,
      title: 'Siapkan kerja sekolah Matematik',
      scheduledTime: '3:30 petang',
      completed: false,
      defaultPhotoUrl: '/src/assets/images/math_homework_1797310050736.jpg',
      defaultNotePlaceholder:
        'Semua soalan Matematik muka surat 14 dah siap.',
      acknowledgedByParent: false,
      reminderEnabled: true,
      reminderOffsetMinutes: 10,
    },
    {
      id: `${childId}-task-bag`,
      childId,
      childName,
      title: 'Kemas beg untuk esok',
      scheduledTime: '5:00 petang',
      completed: false,
      defaultPhotoUrl:
        '/src/assets/images/school_bag_packed_1797310053652.jpg',
      defaultNotePlaceholder:
        'Buku teks dan botol air sudah disusun dalam beg.',
      acknowledgedByParent: false,
      reminderEnabled: true,
      reminderOffsetMinutes: 10,
    },
  ];
}

export const INITIAL_DAILY_TASKS: DailyTask[] = createTemplateTasksForChild(
  INITIAL_CHILDREN[0].id,
  INITIAL_CHILDREN[0].name,
  true
);
