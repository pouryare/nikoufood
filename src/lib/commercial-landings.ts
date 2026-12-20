import type { ProductFilter } from './cms'

type Link = { href: string; label: string }

type CommercialLanding = {
  path: string
  title: string
  heading: string
  intro: string
  sections: { title: string; text: string }[]
  primary: Link
  links: Link[]
  catalog?: { filter: ProductFilter; market?: string }
  service?: { city?: string }
}

const single = { href: '/products/single-serve', label: 'کرهٔ تک‌نفرهٔ رستورانی' }
const bulk = { href: '/products/bulk', label: 'کرهٔ فلهٔ گیاهی و حیوانی' }
const plant = { href: '/products/plant-butter', label: 'کرهٔ گیاهی فله' }
const wholesale = { href: '/wholesale-butter', label: 'راهنمای خرید عمدهٔ کره' }
const quote = { href: '/contact#form', label: 'استعلام قیمت عمده' }
const calculator = { href: '/contact#calculator', label: 'برآورد مصرف ماهانه' }
const distribution = { href: '/network', label: 'شبکهٔ توزیع نیکو' }
const tehran = { href: '/distribution/tehran', label: 'پخش کره در تهران' }
const hotels = { href: '/industries/hotels', label: 'تأمین کره برای هتل‌ها' }
const catering = { href: '/industries/catering', label: 'تأمین کره برای کترینگ' }
const agency = { href: '/agency', label: 'نمایندگی فروش کره' }

export const catalogLandings = {
  'single-serve': {
    path: single.href,
    title: 'خرید عمده کره تک‌نفره رستورانی | قیمت کره گیاهی فرم‌سیل',
    heading: 'خرید عمده کرهٔ تک‌نفرهٔ رستورانی',
    intro: 'کرهٔ گیاهی تک‌نفرهٔ فرم‌سیل آلانیک، پاک‌خواه و خرسند برای سرو کنار چلوکباب، هتل و کترینگ. محصولات را مقایسه کنید و قیمت عمده را از نیکو اعتماد بپرسید.',
    sections: [
      { title: 'برای هر پرس یک بسته در نظر بگیرید', text: 'تعداد پرس‌هایی را که با کره سرو می‌کنید در تعداد روزهای کاری ماه ضرب کنید. محاسبه‌گر نیکو برآورد را به فرم خرید منتقل می‌کند.' },
      { title: 'وزن و تعداد در کارتن را بررسی کنید', text: 'وزن بستهٔ آلانیک تک‌نفره ۱۰ گرم است. برای محصول انتخابی، تعداد بسته در کارتن و وزن بسته را پیش از سفارش از فروش بپرسید.' },
    ],
    primary: quote,
    links: [calculator, bulk, hotels, catering],
    catalog: { filter: { category: 'single-serve' } },
  },
  bulk: {
    path: bulk.href,
    title: 'خرید عمده کره فله گیاهی و حیوانی | استعلام قیمت',
    heading: 'خرید کرهٔ فله برای رستوران و آشپزخانهٔ صنعتی',
    intro: 'کرهٔ گیاهی فلهٔ آلانیک و پاک‌خواه و کرهٔ حیوانی فلهٔ خرسند را برای پخت‌وپز در رستوران و آشپزخانهٔ صنعتی مقایسه کنید.',
    sections: [
      { title: 'نوع کره را از روی دستور پخت انتخاب کنید', text: 'اگر در دستور پخت از کرهٔ گیاهی استفاده می‌کنید، آلانیک و پاک‌خواه را بررسی کنید. اگر کرهٔ حیوانی لازم دارید، مشخصات خرسند را ببینید.' },
      { title: 'مقدار لازم را به کیلوگرم بنویسید', text: 'در فرم استعلام، نام محصول، مقدار تقریبی و شهر تحویل را بنویسید و دربارهٔ وزن بسته و حداقل سفارش سؤال کنید.' },
    ],
    primary: quote,
    links: [plant, { href: '/products/bulk-animal', label: 'کرهٔ حیوانی فلهٔ خرسند' }, wholesale, single],
    catalog: { filter: { category: 'bulk' } },
  },
  'plant-butter': {
    path: plant.href,
    title: 'خرید عمده کره گیاهی فله آلانیک و پاک‌خواه',
    heading: 'کرهٔ گیاهی فله برای پخت‌وپز',
    intro: 'محصولات فلهٔ گیاهی آلانیک و پاک‌خواه برای آشپزخانه‌های حرفه‌ای، مراکز تهیهٔ غذا و خریداران عمده.',
    sections: [
      { title: 'آلانیک و پاک‌خواه را کنار هم ببینید', text: 'نوع بسته‌بندی و مشخصات ثبت‌شدهٔ هر محصول را مرور کنید. برای مقایسه کنار هم، وزن بسته، حداقل سفارش و قیمت را برای هر دو برند استعلام کنید.' },
      { title: 'شرایط نگهداری را از روی بسته‌بندی تأیید کنید', text: 'اگر برای انبار یا تولید برنامه‌ریزی می‌کنید، مشخصات نگهداری و تاریخ مصرف محموله را هنگام استعلام بپرسید.' },
    ],
    primary: quote,
    links: [bulk, wholesale],
    catalog: { filter: { category: 'bulk', fatType: 'plant' } },
  },
} satisfies Record<string, CommercialLanding>

export const industryLandings = {
  hotels: {
    path: hotels.href,
    title: 'تأمین کره تک‌نفره هتلی و خرید عمده',
    heading: 'کرهٔ تک‌نفره برای هتل‌ها',
    service: {},
    intro: 'بسته‌های تک‌نفرهٔ نیکو برای سرو در رستوران، روم‌سرویس و پذیرایی هتل.',
    sections: [
      { title: 'مصرف هر بخش را جداگانه برآورد کنید', text: 'تعداد وعده‌هایی را که با کره سرو می‌شوند، به تفکیک رستوران، روم‌سرویس و پذیرایی برآورد کنید. سفارش عمده را با مجموع این نیازها هماهنگ کنید.' },
      { title: 'تحویل را با برنامهٔ پذیرایی هماهنگ کنید', text: 'شهر تحویل، تاریخ مورد نیاز و نام محصول را برای تیم فروش بنویسید تا شرایط سفارش مشخص شود.' },
    ],
    primary: quote,
    links: [single, calculator],
    catalog: { filter: { category: 'single-serve' }, market: 'hotels' },
  },
  catering: {
    path: catering.href,
    title: 'خرید عمده کره تک‌نفره برای کترینگ و غذای پرسی',
    heading: 'تأمین کره برای کترینگ‌ها',
    service: {},
    intro: 'کرهٔ فرم‌سیل تک‌نفره برای بسته‌بندی کنار غذای پرسی و گزینه‌های فله برای آشپزخانهٔ کترینگ.',
    sections: [
      { title: 'سفارش روزانه یا پذیرایی یک رویداد', text: 'برای هر سفارش، تعداد پرس‌هایی را که کره همراهشان سرو می‌شود مشخص کنید. برای رویداد، تاریخ و محل تحویل را هم در استعلام بنویسید.' },
      { title: 'مصرف پخت را جدا حساب کنید', text: 'کره‌ای که در دستور پخت استفاده می‌کنید را به کیلوگرم برآورد کنید. تعداد بسته‌های تک‌نفره را جداگانه در درخواست بنویسید.' },
    ],
    primary: quote,
    links: [single, bulk, calculator],
    catalog: { filter: { category: 'single-serve' }, market: 'catering' },
  },
} satisfies Record<string, CommercialLanding>

export const serviceLandings = {
  wholesale: {
    path: wholesale.href,
    title: 'خرید عمده کره از نیکو اعتماد | استعلام قیمت و تحویل',
    heading: 'خرید عمدهٔ کره از نیکو اعتماد',
    service: {},
    intro: 'برای سفارش کرهٔ رستوران، هتل یا کترینگ، ابتدا محصول و مقدار مورد نیازتان را مشخص کنید. تیم فروش نیکو قیمت و شرایط تحویل را با شما بررسی می‌کند.',
    sections: [
      { title: '۱. شکل مصرف را مشخص کنید', text: 'برای سرو کنار هر پرس، بستهٔ تک‌نفره انتخاب کنید. برای مصرف در دستور پخت، کرهٔ فلهٔ گیاهی یا حیوانی را بررسی کنید.' },
      { title: '۲. تعداد بسته یا وزن سفارش را برآورد کنید', text: 'تعداد مورد نیاز برای سرو را به بسته و مصرف آشپزخانه را به کیلوگرم بنویسید.' },
      { title: '۳. شرایط سفارش را بپرسید', text: 'نام محصول، مقدار و شهر تحویل را بفرستید. هنگام استعلام می‌توانید وزن بسته، تعداد در کارتن، حداقل سفارش و زمان تحویل را هم بپرسید.' },
    ],
    primary: quote,
    links: [single, bulk, hotels, catering, tehran, agency],
  },
  tehran: {
    path: tehran.href,
    title: 'پخش عمده کره در تهران | طعمینو و ارس',
    heading: 'پخش عمدهٔ کره در تهران',
    service: { city: 'تهران' },
    intro: 'برای تهیهٔ محصولات نیکو اعتماد در شرق تهران با طعمینو و در غرب تهران با ارس در ارتباط باشید.',
    sections: [
      { title: 'شرق تهران، طعمینو', text: 'طعمینو مسئول پخش محصولات نیکو در شرق تهران است. هنگام استعلام، محله و نشانی محل تحویل را مشخص کنید.' },
      { title: 'غرب تهران، ارس', text: 'ارس مسئول پخش محصولات نیکو در غرب تهران است. دربارهٔ مقدار سفارش و زمان تحویل از تیم فروش بپرسید.' },
      { title: 'تحویل خارج از تهران', text: 'برای دیدن وضع پخش و راه هماهنگی در شهرهای دیگر، استان خود را در صفحهٔ شبکهٔ توزیع انتخاب کنید.' },
    ],
    primary: quote,
    links: [distribution, wholesale],
  },
  agency: {
    path: agency.href,
    title: 'درخواست نمایندگی فروش و پخش کره نیکو اعتماد',
    heading: 'نمایندگی فروش و پخش کرهٔ نیکو',
    service: {},
    intro: 'اگر در شهر یا استان خود شبکهٔ فروش و امکانات پخش مواد غذایی دارید، می‌توانید برای همکاری با نیکو اعتماد درخواست بدهید.',
    sections: [
      { title: 'دربارهٔ منطقهٔ فعالیتتان بنویسید', text: 'استان، شهرهای تحت پوشش و نوع مشتریانی را که به آن‌ها خدمات می‌دهید مشخص کنید.' },
      { title: 'امکانات فروش و پخش را معرفی کنید', text: 'از سابقهٔ فروش و امکانات نگهداری و تحویل محصول بگویید. تیم نیکو درخواست را بررسی می‌کند و در صورت نیاز با شما تماس می‌گیرد.' },
    ],
    primary: { href: '/contact?type=representation#form', label: 'ثبت درخواست نمایندگی' },
    links: [distribution, wholesale],
  },
} satisfies Record<string, CommercialLanding>

export const commercialLandings: CommercialLanding[] = [
  ...Object.values(catalogLandings),
  ...Object.values(industryLandings),
  ...Object.values(serviceLandings),
]

export type { CommercialLanding }
