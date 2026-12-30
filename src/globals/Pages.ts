import { queuePageAudit } from '../lib/seo/audit'
import type { GlobalConfig } from 'payload'
import { anyone, isStaff } from '../access'
import {
  cardsField,
  checkbox,
  formCopyField,
  iconField,
  image,
  itemsField,
  linkGroup,
  number,
  pageHeaderField,
  sectionHeadField,
  text,
  textarea,
} from '../fields/helpers'
import { indexNowGlobalChange } from '../lib/seo/indexnow-hooks'
import { revalidateGlobalChange } from '../hooks/revalidate'
import { applyUploadEditsGlobal } from '../hooks/apply-upload-edits'

const page = (slug: string, label: string, fields: GlobalConfig['fields']): GlobalConfig => ({
  slug,
  label,
  admin: { group: 'صفحه‌ها' },
  access: { read: anyone, update: isStaff },
  hooks: { beforeOperation: [applyUploadEditsGlobal], afterChange: [revalidateGlobalChange, indexNowGlobalChange, async ({ doc, req }) => {
    const path = { 'home-page': '/', 'about-page': '/about', 'network-page': '/network',
      'representation-page': '/agency', 'contact-page': '/contact' }[slug]
    if (path) await queuePageAudit(req.payload, path, req)
    return doc
  }] },
  fields,
})


/** Caption + vignette controls for one film version; shared by the original and the two video versions. */
function filmCaptionFields(): GlobalConfig['fields'] {
  return [
    textarea('caption', 'جملهٔ بالای فیلم (روی تصویر، بالای صفحه)', {
      admin: {
        description:
          'این جمله بالای فیلم، روی خود تصویر نمایش داده می‌شود. برای پنهان کردن آن، این متن را خالی بگذارید یا گزینهٔ «نمایش جمله» را خاموش کنید.',
      },
    }),
    checkbox('captionEnabled', 'نمایش جملهٔ بالای فیلم', true),
    {
      name: 'captionAlign',
      label: 'جای جملهٔ بالای فیلم',
      type: 'select',
      defaultValue: 'center',
      options: [
        { label: 'وسط', value: 'center' },
        { label: 'ابتدا (راست)', value: 'start' },
        { label: 'انتها (چپ)', value: 'end' },
      ],
    },
    {
      name: 'captionSize',
      label: 'اندازهٔ جملهٔ بالای فیلم',
      type: 'select',
      defaultValue: 'medium',
      options: [
        { label: 'کوچک', value: 'small' },
        { label: 'متوسط', value: 'medium' },
        { label: 'بزرگ', value: 'large' },
      ],
    },
    number('vignette', 'تیرگی دور فیلم (۰ تا ۳۰ درصد از هر لبه)', {
      defaultValue: 16,
      min: 0,
      max: 30,
      admin: {
        description:
          'حاشیهٔ تیرهٔ ملایم دور چهار طرف فیلم با رنگ پس‌زمینهٔ سایت. ۰ یعنی بدون تیرگی.',
      },
    }),
  ]
}

/** A finished scroll film and its own progress labels, stored beside the original. */
function filmVersionFields(): GlobalConfig['fields'] {
  return [
    textarea('intro', 'معرفی کوتاه'),
    ...filmCaptionFields(),
    { name: 'video', label: 'ویدیوی اصلی', type: 'upload', relationTo: 'media', filterOptions: { mimeType: { contains: 'video/' } } },
    { name: 'videoMobile', label: 'ویدیوی موبایل (اختیاری)', type: 'upload', relationTo: 'media', filterOptions: { mimeType: { contains: 'video/' } } },
    itemsField('chapters', 'بخش‌های نوار پیشرفت', [
      text('label', 'عنوان کوتاه', { required: true }),
      number('startPercent', 'شروع بخش (درصد پیشرفت فیلم)', {
        min: 0,
        max: 99.99,
        admin: { description: 'بخش اول از صفر شروع می‌شود. درصدها را به ترتیب وارد کنید. برای بخش‌های هم‌اندازه، درصدها را خالی بگذارید.' },
      }),
    ], {
      maxRows: 8,
      validate: (rows: { startPercent?: number | null }[] | null | undefined) => {
        const starts = (rows ?? []).map((row) => row.startPercent)
        if (starts.every((start) => start == null)) return true
        return starts[0] === 0 && starts.every((start, i) => typeof start === 'number' && (i === 0 || start > (starts[i - 1] ?? 100)))
          ? true
          : 'درصد شروع همهٔ بخش‌ها را از صفر و به ترتیب صعودی وارد کنید.'
      },
    }),
  ]
}

/** One picture area of a film scene: its text, picture(s), optional video and a gold drawing used until media exists. */
function filmSideFields(): GlobalConfig['fields'] {
  return [
    text('title', 'عنوان'),
    textarea('text', 'متن'),
    image('image', 'تصویر (افقی برای تک‌تصویر، عمودی/مربعی برای دو‌نیمه)'),
    image('imageMobile', 'تصویر عمودی برای موبایل (اختیاری)'),
    {
      name: 'video',
      label: 'ویدیو (اختیاری)',
      type: 'upload',
      relationTo: 'media',
      admin: { description: 'ویدیوی کوتاه mp4 یا webm بدون صدا؛ با اسکرول جلو و عقب می‌رود.' },
    },
    {
      name: 'videoMobile',
      label: 'ویدیوی عمودی برای موبایل (اختیاری)',
      type: 'upload',
      relationTo: 'media',
      admin: { description: 'اگر خالی باشد، در موبایل وسطِ همان ویدیوی بالا نمایش داده می‌شود.' },
    },
    {
      name: 'art',
      label: 'طرح خطی جایگزین',
      type: 'select',
      defaultValue: 'none',
      admin: { description: 'تا وقتی تصویر یا ویدیو نیست، این طرح طلایی نمایش داده می‌شود.' },
      options: [
        { label: 'بدون طرح', value: 'none' },
        { label: 'مزرعه و گاو', value: 'farm' },
        { label: 'دانه (آفتابگردان)', value: 'seed' },
        { label: 'شیر', value: 'milk' },
        { label: 'روغن', value: 'oil' },
        { label: 'خامه', value: 'cream' },
        { label: 'کره', value: 'butter' },
        { label: 'سفره', value: 'table' },
      ],
    },
  ] as GlobalConfig['fields']
}

export const HomePage = page('home-page', 'صفحه اصلی', [
  {
    name: 'hero',
    label: 'بخش اول (Hero)',
    type: 'group',
    fields: [
      text('eyebrow', 'عنوان کوچک'),
      {
        type: 'row',
        fields: [
          text('wordTop', 'کلمه بالا', { admin: { width: '33%' } }),
          text('wordMiddle', 'کلمه وسط', { admin: { width: '33%' } }),
          text('wordBottom', 'کلمه پایین', { admin: { width: '33%' } }),
        ],
      },
      textarea('subtitle', 'متن زیر تیتر'),
      linkGroup('primaryCta', 'دکمه اصلی'),
      linkGroup('secondaryCta', 'دکمه دوم'),
      image('image', 'تصویر کره (PNG/WebP بدون پس‌زمینه)', {
        admin: { description: 'اگر خالی باشد، یک کره سه‌بعدی نمونه نمایش داده می‌شود. با آپلود تصویر واقعی، جایگزین می‌شود.' },
      }),
      {
        name: 'butterVariant',
        label: 'شکل کرهٔ سه‌بعدی بخش اول',
        type: 'select',
        defaultValue: 'curl',
        admin: {
          description:
            '«پیچ‌خورده» همان کرهٔ حلقه‌ای امروز است. «قالب کره» همان قطعه‌ای است که در ادامهٔ صفحه سفر می‌کند: ذوب می‌شود، می‌چکد و با اسکرول جمع‌تر می‌شود تا کرهٔ کوچک سفرش را شروع کند (در این حالت، کرهٔ کوچک در بخش اول دیده نمی‌شود). فقط وقتی تصویر واقعی آپلود نشده و سه‌بعدی فعال است.',
        },
        options: [
          { label: 'پیچ‌خورده (حلقهٔ کره)', value: 'curl' },
          { label: 'قالب کره (همان کرهٔ مسافر)', value: 'pat' },
        ],
      },
      checkbox('puddleShow', 'حوضچهٔ کرهٔ آب‌شده زیر کرهٔ سه‌بعدی', false, {
        admin: {
          description:
            'به‌صورت پیش‌فرض پنهان است و کره فقط می‌چکد. وقتی روشن شود، قطره‌ها زیر کره حوضچه می‌سازند و با هر بار چکیدن بزرگ‌تر می‌شود.',
        },
      }),
    ],
  },
  {
    name: 'melt',
    label: 'ذوب شدن کره روی برنج (بعد از بخش اول)',
    type: 'group',
    admin: {
      description:
        'کرهٔ بخش اول روی برنج داغ می‌افتد و آب می‌شود؛ ویدیو با اسکرول جلو و عقب می‌رود. این بخش فقط وقتی نمایش داده می‌شود که ویدیو آپلود شده باشد.',
    },
    fields: [
      checkbox('enabled', 'نمایش داده شود', true),
      { name: 'video', label: 'ویدیوی افقی (۱۶:۹)', type: 'upload', relationTo: 'media' },
      { name: 'videoMobile', label: 'ویدیوی عمودی برای موبایل (۹:۱۶)', type: 'upload', relationTo: 'media' },
      text('line', 'جمله‌ای که در پایان ظاهر می‌شود'),
    ],
  },
  {
    name: 'film',
    label: 'فیلم اسکرولی صفحهٔ اصلی',
    type: 'group',
    admin: {
      description:
        'یک فیلم با چند صحنه که با اسکرول جلو می‌رود. جایی که مراحل تولید کرهٔ گیاهی و حیوانی یکی است، صحنه «تک‌تصویر» است؛ جایی که فرق دارند، «دو‌نیمه» است (گیاهی سمت راست، حیوانی سمت چپ؛ در موبایل بالا و پایین).',
    },
    fields: [
      checkbox('enabled', 'نمایش داده شود', true),
      {
        name: 'activeVersion',
        label: 'نسخهٔ روی سایت',
        type: 'select',
        defaultValue: 'original',
        options: [
          { label: 'نسخهٔ اصلی · از مزرعه تا سفره', value: 'original' },
          { label: 'نسخهٔ ویدیویی اول', value: 'first' },
          { label: 'نسخهٔ ویدیویی دوم', value: 'second' },
        ],
      },
      { name: 'first', label: 'نسخهٔ ویدیویی اول', type: 'group', fields: filmVersionFields() },
      { name: 'second', label: 'نسخهٔ ویدیویی دوم', type: 'group', fields: filmVersionFields() },
      text('eyebrow', 'عنوان کوچک نسخهٔ اصلی'),
      textarea('intro', 'متن کوتاه نسخهٔ اصلی'),
      ...filmCaptionFields(),
      {
        type: 'row',
        fields: [
          text('plantLabel', 'برچسب سمت گیاهی', { admin: { width: '50%' } }),
          text('animalLabel', 'برچسب سمت حیوانی', { admin: { width: '50%' } }),
        ],
      },
      {
        name: 'video',
        label: 'ویدیوی کامل فیلم (اختیاری)',
        type: 'upload',
        relationTo: 'media',
        admin: { description: 'اگر یک ویدیوی آماده (حتی با تقسیم صفحه در خود ویدیو) آپلود شود، همین ویدیو با اسکرول جلو و عقب می‌رود و متن صحنه‌ها روی آن می‌نشیند.' },
      },
      {
        name: 'videoMobile',
        label: 'ویدیوی عمودی برای موبایل (اختیاری)',
        type: 'upload',
        relationTo: 'media',
      },
      itemsField(
        'scenes',
        'صحنه‌ها',
        [
          {
            name: 'layout',
            label: 'نوع صحنه',
            type: 'select',
            defaultValue: 'single',
            required: true,
            options: [
              { label: 'تک‌تصویر (مرحلهٔ مشترک)', value: 'single' },
              { label: 'دو‌نیمه (گیاهی | حیوانی)', value: 'split' },
            ],
          },
          text('kicker', 'عنوان کوتاه صحنه (در نوار پیشرفت)', { required: true }),
          {
            name: 'sound',
            label: 'صدای صحنه (وقتی بازدیدکننده صدا را روشن کرده باشد)',
            type: 'select',
            defaultValue: 'none',
            options: [
              { label: 'بی‌صدا', value: 'none' },
              { label: 'مزرعه (باد و پرنده‌ها)', value: 'farm' },
              { label: 'ریختن شیر', value: 'milk' },
              { label: 'جلز کره روی برنج داغ', value: 'sizzle' },
            ],
            admin: { description: 'فایل صداها در «تنظیمات سایت ← امکانات ← صداها» گذاشته می‌شود.' },
          },
          { name: 'single', label: 'تک‌تصویر', type: 'group', admin: { condition: (_d: unknown, sibling: { layout?: string }) => sibling?.layout !== 'split' }, fields: filmSideFields() },
          { name: 'plant', label: 'سمت گیاهی', type: 'group', admin: { condition: (_d: unknown, sibling: { layout?: string }) => sibling?.layout === 'split' }, fields: filmSideFields() },
          { name: 'animal', label: 'سمت حیوانی', type: 'group', admin: { condition: (_d: unknown, sibling: { layout?: string }) => sibling?.layout === 'split' }, fields: filmSideFields() },
        ],
        { admin: { initCollapsed: true } },
      ),
    ],
  },
  sectionHeadField('intro', 'معرفی شرکت', [
    itemsField('highlights', 'نکات برجسته (فقط اعداد واقعی)', [
      text('value', 'مقدار', { required: true }),
      text('label', 'عنوان', { required: true }),
    ]),
    linkGroup('cta', 'لینک'),
  ]),
  sectionHeadField('sizes', 'فله‌ای یا تک‌نفره (بخش ثابتی که قالب بزرگ کره به بسته‌های کوچک تبدیل می‌شود)', [
    checkbox('enabled', 'نمایش داده شود', true),
    text('bulkLabel', 'نام اندازهٔ بزرگ (مثلاً «فله‌ای»)'),
    textarea('bulkText', 'توضیح اندازهٔ بزرگ'),
    text('singleLabel', 'نام اندازهٔ کوچک (مثلاً «تک‌نفره»)'),
    textarea('singleText', 'توضیح اندازهٔ کوچک'),
    checkbox('packEnabled', 'در پایان این بخش، یک بستهٔ تک‌نفره با اسکرول باز شود و اجزایش دیده شود', true),
    text('packTitle', 'جملهٔ کنار بستهٔ باز‌شونده'),
  ]),
  sectionHeadField('products', 'بخش محصولات', [
    text('ctaLabel', 'متن دکمه'),
    checkbox('showMarkets', 'نمایش نوار متحرک «مناسب برای» (از فهرست بازارهای هدف)', true),
  ]),
  sectionHeadField('finder', 'کسب‌وکار شما چیست؟ (فهرست بزرگ بازارها و محصولات مناسب هر کدام)', [
    checkbox('enabled', 'نمایش داده شود', true),
    textarea('emptyText', 'متن وقتی برای یک بازار محصولی انتخاب نشده'),
    linkGroup('cta', 'دکمه'),
  ]),
  sectionHeadField('kitchenDay', 'یک روز در آشپزخانه (صبح تا شب در چند ثانیه، خودکار پخش می‌شود)', [
    checkbox('enabled', 'نمایش داده شود', true),
    number('seconds', 'طول یک روز کامل (ثانیه)', { defaultValue: 21, min: 8, max: 60 }),
    itemsField(
      'scenes',
      'وعده‌ها (به ترتیب: صبح، ظهر، شب)',
      [
        text('time', 'زمان (مثلاً «صبح»)', { required: true }),
        text('title', 'عنوان', { required: true }),
        textarea('text', 'توضیح'),
        { name: 'market', label: 'بازار', type: 'relationship', relationTo: 'markets' },
        linkGroup('link', 'دکمه (مثلاً به محصول مناسب)'),
      ],
      {
        maxRows: 3,
        admin: {
          description:
            'سه وعده: اولی صبح (بستهٔ تک‌نفره روی میز صبحانه)، دومی ظهر (چلو با کره) و سومی شب (کرهٔ فله‌ای کنار دیگ بزرگ) نمایش داده می‌شود. اگر خالی باشد، سه وعدهٔ پیش‌فرض نمایش داده می‌شوند.',
        },
      },
    ),
  ]),
  sectionHeadField('table', 'سفرهٔ ایرانی (هر غذا و کرهٔ مناسبش)', [
    checkbox('enabled', 'نمایش داده شود', true),
    image('image', 'تصویر سفره از بالا', {
      admin: { description: 'اگر خالی باشد، تصویر نمونهٔ خود سایت نمایش داده می‌شود.' },
    }),
    text('hint', 'راهنمای کوتاه (مثلاً «روی هر غذا بزنید»)'),
    text('pairLabel', 'عنوان کارت کره (مثلاً «کرهٔ مناسب این غذا»)'),
    number('butterDish', 'کرهٔ مسافر روی کدام غذا فرود بیاید (شمارهٔ غذا در فهرست، از ۱)', { min: 1, admin: { description: 'اگر خالی باشد، روی غذای اول.' } }),
    text('nooshJan', 'نوشته‌ای که بعد از ذوب کره با طلا روی تصویر نوشته می‌شود (مثلاً «نوش جان»)', {
      admin: { description: 'روشن و خاموش کردنش در تنظیمات سایت › جلوه‌های ویژه است.' },
    }),
    {
      name: 'toy',
      label: 'بازی کوچک پایان بخش: کره را روی برنج بکشید',
      type: 'group',
      fields: [checkbox('enabled', 'نمایش داده شود', true), text('title', 'عنوان'), text('hint', 'راهنما'), text('doneText', 'پیام پایان')],
    },
    itemsField(
      'dishes',
      'غذاها',
      [
        text('name', 'نام غذا', { required: true }),
        {
          type: 'row',
          fields: [
            number('x', 'جای افقی روی تصویر (٪ از چپ)', { required: true, min: 0, max: 100, admin: { width: '50%' } }),
            number('y', 'جای عمودی روی تصویر (٪ از بالا)', { required: true, min: 0, max: 100, admin: { width: '50%' } }),
          ],
        },
        { name: 'product', label: 'کرهٔ مناسب این غذا', type: 'relationship', relationTo: 'products' },
        text('note', 'توضیح کوتاه (اختیاری)'),
      ],
      { admin: { description: 'اگر خالی باشد، چهار غذای تصویر نمونه نمایش داده می‌شوند.' } },
    ),
  ]),
  sectionHeadField('brands', 'بخش برندها'),
  sectionHeadField('distribution', 'بخش شبکه توزیع', [
    text('tehranTitle', 'عنوان کارت تهران'),
    textarea('tehranText', 'متن کارت تهران'),
    text('provincesTitle', 'عنوان کارت شهرستان‌ها'),
    textarea('provincesText', 'متن کارت شهرستان‌ها'),
    checkbox('routeEnabled', 'به جای دو کارت، مسیر طلایی مرحله‌به‌مرحله نمایش داده شود', true),
    itemsField(
      'steps',
      'مراحل مسیر (از بسته‌بندی تا آشپزخانه)',
      [
        text('title', 'عنوان', { required: true }),
        textarea('text', 'توضیح'),
        text('short', 'نام کوتاه روی تصویر مسیر (مثلاً «تهران · نیکو اعتماد»)'),
        iconField(),
      ],
      { maxRows: 4, admin: { description: 'چهار مرحله: بسته‌بندی، مرکز پخش، استان‌ها، آشپزخانه‌ها. اگر خالی باشد، چهار مرحلهٔ پیش‌فرض نمایش داده می‌شوند.' } },
    ),
  ]),
  sectionHeadField('map', 'نقشه ایران', [text('ctaLabel', 'متن دکمه')]),
  sectionHeadField('trust', 'اعتمادسازی', [
    text('bigWord', 'کلمهٔ بزرگی که پیش از این بخش صفحه را پر می‌کند و در تیتر جا می‌گیرد (مثلاً «اعتماد»)', {
      admin: { description: 'بهتر است این کلمه در خود تیتر هم باشد. خالی بگذارید تا این جلوه نمایش داده نشود.' },
    }),
    itemsField('items', 'موارد', [text('title', 'عنوان', { required: true }), textarea('text', 'توضیح'), iconField()]),
  ]),
  sectionHeadField('partnership', 'همکاری و نمایندگی (مخاطبان و مزایا از «همکاری با ما» و شرایط از «جذب نمایندگی» خوانده می‌شود)', [
    checkbox('enabled', 'نمایش داده شود', true),
  ]),
  {
    name: 'butter',
    label: 'کرهٔ مسافر (یک تکه کره که با اسکرول از بخشی به بخش دیگر می‌رود)',
    type: 'group',
    admin: { description: 'روشن و خاموش کردن کلی آن در تنظیمات سایت › جلوه‌های ویژه است.' },
    fields: [
      {
        name: 'stops',
        label: 'جاهای توقف',
        type: 'select',
        hasMany: true,
        defaultValue: ['hero', 'intro', 'sizes', 'finder', 'table'],
        options: [
          { label: 'روی کلمهٔ طلایی بخش اول', value: 'hero' },
          { label: 'کنار متن معرفی', value: 'intro' },
          { label: 'کنار قالب بزرگ (فله‌ای یا تک‌نفره)', value: 'sizes' },
          { label: 'کنار تیتر «کسب‌وکار شما چیست؟»', value: 'finder' },
          { label: 'روی برنج سفره (آنجا ذوب می‌شود)', value: 'table' },
        ],
      },
      {
        name: 'continuousJourney',
        label: 'سفر پیوسته از بخش اول تا معرفی',
        type: 'checkbox',
        defaultValue: true,
        admin: {
          description:
            'وقتی روشن است، همان قطعهٔ کرهٔ بخش اول (قالب سه‌بعدی) با اسکرول کم‌کم کوچک می‌شود و کرهٔ مسافر از همان‌جا — در همان اندازه و زاویه — سفرش را به سمت بخش معرفی ادامه می‌دهد؛ بدون اینکه دو کره هم‌زمان دیده شوند. حرکت از نیمهٔ بخش اول شروع می‌شود و با اسکرول برگشت، دقیقاً برعکس برمی‌گردد.',
        },
      },
      {
        name: 'overlapMode',
        label: 'رفتار کره روی محتوا',
        type: 'select',
        defaultValue: 'gutter',
        admin: {
          description: 'هنگام سفر بین بخش اول و معرفی، کره روی محتوا چطور رفتار کند. «کناره» همیشه در حاشیهٔ کناری و روی همه‌چیز است؛ «فقط فضای خالی» روی پس‌زمینهٔ خالی می‌لغزد و از روی متن و تصویر رد نمی‌شود؛ «پشت محتوا» هنگام عبور از بخش‌ها پشت محتوا پنهان می‌شود؛ «روح» روی محتوا نیمه‌شفاف می‌شود.',
        },
        options: [
          { label: 'کناره — همیشه روی محتوا، در حاشیهٔ کناری', value: 'gutter' },
          { label: 'فقط فضای خالی — روی پس‌زمینه، هرگز روی متن/تصویر', value: 'emptyOnly' },
          { label: 'پشت محتوا — هنگام عبور پنهان می‌شود', value: 'behind' },
          { label: 'روح — روی محتوا نیمه‌شفاف', value: 'ghost' },
        ],
      },
      {
        name: 'gapMode',
        label: 'نمایش کره بین بخش اول و معرفی',
        type: 'select',
        defaultValue: 'overlay',
        admin: {
          description: 'بین خروج از بخش اول و رسیدن به بخش معرفی، کره دیده شود یا نه. «همیشه روی صفحه»: قطعه در کل مسیر روی صفحه شناور است. «فقط در بخش اول»: بعد از بخش اول ناپدید می‌شود و درست قبل از معرفی برمی‌گردد. «نخ طلایی»: بین راه فقط نخ نشان داده می‌شود و قطعه نزدیک معرفی ظاهر می‌شود.',
        },
        options: [
          { label: 'همیشه روی صفحه (شناور در کل مسیر)', value: 'overlay' },
          { label: 'فقط در بخش اول، بعد نزدیک معرفی', value: 'heroOnly' },
          { label: 'نخ طلایی بین راه، قطعه نزدیک معرفی', value: 'thread' },
        ],
      },
      {
        name: 'curlJourney',
        label: 'سفر پیوسته در حالت «پیچ‌خورده»',
        type: 'select',
        defaultValue: 'morphToPat',
        admin: {
          description: 'وقتی شکل بخش اول روی «پیچ‌خورده» است، سفر پیوسته چطور باشد. «حلقه در قالب ذوب می‌شود»: حلقه در مسیر سفر به قالب تبدیل می‌شود و سفر با قالب ادامه پیدا می‌کند. «بدون سفر پیوسته»: کرهٔ حلقه‌ای در بخش اول می‌ماند و کرهٔ مسافر مثل قبل از معرفی شروع می‌شود.',
        },
        options: [
          { label: 'حلقه در قالب ذوب می‌شود (سفر با قالب ادامه دارد)', value: 'morphToPat' },
          { label: 'بدون سفر پیوسته در حالت پیچ‌خورده', value: 'off' },
        ],
      },
    ],
  },
  {
    name: 'finalCta',
    label: 'دعوت به اقدام پایانی',
    type: 'group',
    fields: [text('title', 'تیتر'), textarea('text', 'متن'), linkGroup('primary', 'دکمه اول'), linkGroup('secondary', 'دکمه دوم'), linkGroup('tertiary', 'دکمه سوم')],
  },
])

export const AboutPage = page('about-page', 'درباره ما', [
  pageHeaderField,
  itemsField('chapters', 'فصل‌های داستان', [
    text('kicker', 'عنوان کوچک'),
    text('title', 'عنوان', { required: true }),
    textarea('text', 'متن'),
    image('image', 'تصویر'),
  ]),
  itemsField('milestones', 'مسیر شرکت (فقط رویدادهای واقعی)', [
    text('year', 'سال', { required: true }),
    text('title', 'عنوان', { required: true }),
    textarea('text', 'توضیح'),
  ]),
  { name: 'vision', label: 'چشم‌انداز', type: 'group', fields: [text('title', 'تیتر'), textarea('text', 'متن')] },
  sectionHeadField('board', 'هیئت‌مدیره (عنوان بخش)'),
  itemsField('boardMembers', 'اعضای هیئت‌مدیره', [
    text('name', 'نام و نام خانوادگی', { required: true }),
    text('role', 'سمت (مثلاً «رئیس هیئت‌مدیره»)'),
    textarea('bio', 'معرفی کوتاه (اختیاری)'),
    image('photo', 'عکس (عمودی/مربعی بهتر است؛ اگر خالی باشد، حروف اول نام نمایش داده می‌شود)'),
  ], { admin: { description: 'به هر تعداد که لازم دارید عضو اضافه کنید؛ ترتیب نمایش همان ترتیب این فهرست است. تا وقتی این فهرست خالی باشد، چهار عضو نمونه نمایش داده می‌شوند.' } }),
  cardsField('values', 'ارزش‌ها'),
  { name: 'cta', label: 'دعوت به اقدام', type: 'group', fields: [text('title', 'تیتر'), textarea('text', 'متن'), linkGroup('primary', 'دکمه')] },
])

export const NetworkPage = page('network-page', 'شبکه توزیع و نمایندگی', [
  pageHeaderField,
  {
    name: 'tehran',
    label: 'تهران: پخش مستقیم',
    type: 'group',
    fields: [
      text('title', 'عنوان'),
      textarea('text', 'متن'),
      textarea('officeText', 'معرفی دفتر مرکزی نیکو در تهران'),
      textarea('eastText', 'راهنمای پخش شرق تهران'),
      textarea('westText', 'راهنمای پخش غرب تهران'),
      text('partnerName', 'نام نمایندگان پخش تهران (مثلاً «طعمینو، ارس»)', { defaultValue: 'طعمینو، ارس' }),
      image('partnerLogo', 'لوگوی شرکت پخش'),
      text('partnerUrl', 'نشانی وب‌سایت'),
    ],
  },
  { name: 'provinces', label: 'سایر استان‌ها', type: 'group', fields: [text('title', 'عنوان'), textarea('text', 'متن')] },
  sectionHeadField('map', 'نقشه'),
  itemsField('legend', 'راهنمای نقشه', [text('status', 'وضعیت (direct / covered / open / soon)', { required: true }), text('label', 'متن راهنما', { required: true })]),
  text('stepsTitle', 'عنوان بخش مراحل'),
  cardsField('steps', 'مراحل همکاری به‌عنوان نماینده'),
  text('faqTitle', 'عنوان بخش پرسش‌های پرتکرار'),
  itemsField('faq', 'پرسش‌های پرتکرار', [text('question', 'پرسش', { required: true }), textarea('answer', 'پاسخ', { required: true })], {
    admin: { description: 'وقتی «گفت‌وگوی پرسش و پاسخ» برای این صفحه روشن است، به‌جای این فهرست همان گفت‌وگو نمایش داده می‌شود.' },
  }),
  { name: 'cta', label: 'دعوت به اقدام', type: 'group', fields: [text('title', 'تیتر'), textarea('text', 'متن'), text('label', 'متن دکمه')] },
])

export const PartnershipPage = page('partnership-page', 'همکاری با ما', [
  pageHeaderField,
  cardsField('audiences', 'مخاطبان همکاری'),
  cardsField('benefits', 'مزایای همکاری'),
  sectionHeadField('calculator', 'محاسبه‌گر نیاز (روشن و خاموش کردنش در تنظیمات سایت › امکانات است)'),
  itemsField('businessTypes', 'گزینه‌های نوع کسب‌وکار در فرم', [text('label', 'عنوان', { required: true })]),
  formCopyField(),
])

export const RepresentationPage = page('representation-page', 'جذب نمایندگی', [
  pageHeaderField,
  cardsField('requirements', 'شرایط نمایندگی'),
  cardsField('process', 'مراحل بررسی درخواست'),
  formCopyField(),
])

export const ContactPage = page('contact-page', 'تماس با ما', [pageHeaderField, formCopyField()])

export const ListingPages = page('listing-pages', 'سربرگ صفحه‌های فهرست', [
  { name: 'products', label: 'صفحه محصولات', type: 'group', fields: [pageHeaderField] },
  { name: 'brands', label: 'صفحه برندها', type: 'group', fields: [pageHeaderField] },
  { name: 'articles', label: 'صفحه مقالات', type: 'group', fields: [pageHeaderField] },
  {
    name: 'productCta',
    label: 'دعوت به اقدام پایین صفحه محصول',
    type: 'group',
    fields: [text('title', 'تیتر'), textarea('text', 'متن'), linkGroup('primary', 'دکمه اول'), linkGroup('secondary', 'دکمه دوم')],
  },
])
