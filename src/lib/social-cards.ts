const cards = {
  home: {
    title: 'بهترین کرهٔ رستورانی',
    description: 'از بستهٔ تک‌نفره کنار کوبیده تا کرهٔ فله‌ای برای آشپزخانهٔ رستوران.',
  },
  about: {
    title: 'سال‌ها تجربه، به نام نیکو',
    description: 'داستان نیکو اعتماد، از روزهای نخست در بازار تا عرضهٔ محصولات با سه برند اختصاصی.',
  },
  brands: {
    title: 'سه نام، سه نشان، یک خانواده',
    description: 'با آلانیک، پاک‌خواه و خرسند و بسته‌بندی‌های هر برند آشنا شوید.',
  },
  products: {
    title: 'از سرِ دیگ تا سرِ میز',
    description: 'کرهٔ تک‌نفره برای سرو کنار چلوکباب و کرهٔ فله‌ای برای پخت‌وپز.',
  },
  network: {
    title: 'نیکو در شهر شما',
    description: 'راه خرید در شرق و غرب تهران و وضعیت پخش یا نمایندگی در استان‌ها را ببینید.',
  },
  contact: {
    title: 'تماس با نیکو',
    description: 'قیمت و شرایط تحویل را بپرسید یا برای نمایندگی درخواست ثبت کنید.',
  },
  articles: {
    title: 'از پخت تا سرو',
    description: 'دربارهٔ انتخاب کره و کاربرد آن در آشپزخانه‌های حرفه‌ای بخوانید.',
  },
} as const

export function socialCardFor(path: string) {
  const section = path.split('/')[1] || 'home'
  const key = Object.hasOwn(cards, section) ? section as keyof typeof cards : 'home'
  return { ...cards[key], image: `/social/${key}.jpg`, isLanding: key === section && path.split('/').filter(Boolean).length < 2 }
}
