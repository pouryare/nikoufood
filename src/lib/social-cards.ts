const cards = {
  home: {
    title: 'کره از نیکو',
    description: 'کرهٔ نیکو برای رستوران‌ها و آشپزخانه‌های حرفه‌ای، از بسته‌های تک‌نفره کنار کوبیده تا قالب‌های مخصوص پخت.',
  },
  products: {
    title: 'محصولات نیکو',
    description: 'کرهٔ مناسب کارتان را پیدا کنید. بسته‌های تک‌نفره برای سرو کنار غذا و قالب‌های فله‌ای برای آشپزخانه.',
  },
  about: {
    title: 'دربارهٔ نیکو اعتماد',
    description: 'با داستان نیکو اعتماد و تجربه‌ای که از بازار کره تا تأمین رستوران‌ها و آشپزخانه‌های حرفه‌ای به دست آوردیم آشنا شوید.',
  },
  network: {
    title: 'شبکهٔ توزیع نیکو',
    description: 'مسیر تهیهٔ کرهٔ نیکو برای رستوران‌ها و خریداران عمده در تهران و استان‌ها.',
  },
  contact: {
    title: 'تماس با فروش نیکو',
    description: 'برای سفارش عمده، انتخاب بسته‌بندی و همکاری در فروش و توزیع با تیم نیکو اعتماد در ارتباط باشید.',
  },
  articles: {
    title: 'مقالات نیکو',
    description: 'مطالب نیکو دربارهٔ کره، محصولات و کاربردشان در آشپزخانه‌های حرفه‌ای.',
  },
  brands: {
    title: 'برندهای نیکو',
    description: 'با برندهای نیکو و محصولاتشان برای رستوران‌ها و آشپزخانه‌های حرفه‌ای آشنا شوید.',
  },
} as const

export function socialCardFor(path: string) {
  const section = path.split('/')[1] || 'home'
  const key = Object.hasOwn(cards, section) ? section as keyof typeof cards : 'home'
  return { ...cards[key], image: `/social/${key}.jpg` }
}
