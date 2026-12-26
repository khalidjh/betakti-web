<script lang="ts">
  import { t } from '$lib/i18n';
  import Seo from '$lib/components/seo.svelte';

  // The questions merchants ask about the Salla app «بطاقتي - تصاميم متجرك»
  // (App ID 537359223). Linked from the app's listing in the Salla app store.
  // Keep the answers to what src/routes/salla/app and src/lib/salla do.
  const faq = [
    {
      q: t('وش يسوي تطبيق بطاقتي في سلة؟', 'What does the Betakti app do in Salla?'),
      a: t(
        'يصمم منشورات عروض لمتجرك بالعربي من منتجاتك مباشرة: اسم المتجر، صورة المنتج، السعر برمز الريال الجديد، السعر قبل الخصم، وكود الخصم. تختار المنتج والمناسبة والمقاس، وتنزّل التصميم أو تنسخ نص المنشور.',
        'It designs Arabic promo posts for your store straight from your products: store name, product photo, price with the new riyal symbol, the price before discount and the coupon code. You pick the product, the occasion and the size, then download the design or copy the caption.'
      )
    },
    {
      q: t('وش المناسبات والمقاسات المتوفرة؟', 'Which occasions and sizes are there?'),
      a: t(
        'المناسبات: وصل حديثًا، تخفيض، كود خصم، الجمعة البيضاء، رمضان كريم، عيد مبارك، جمعة مباركة، يوم الأم، العودة للمدارس، تصفية نهاية الموسم، الأكثر مبيعًا، وتوصيل مجاني. المقاسات: ستوري (1080×1920) ومنشور مربع (1080×1080)، تنفع لانستقرام وسناب وتيك توك وواتساب.',
        'Occasions: new arrival, sale, coupon code, White Friday, Ramadan, Eid, Jumuah, Mother’s Day, back to school, end-of-season clearance, best seller and free shipping. Sizes: story (1080×1920) and square post (1080×1080), for Instagram, Snapchat, TikTok and WhatsApp.'
      )
    },
    {
      q: t('من وين يجيب السعر والكوبون؟', 'Where do the price and coupon come from?'),
      a: t(
        'من متجرك في سلة. السعر والسعر قبل الخصم من بيانات المنتج، وكود الخصم من «كوبونات الخصم». إذا غيّرت السعر في متجرك، التصميم الجاي يطلع بالسعر الجديد.',
        'From your Salla store. The price and the price before discount come from the product, and the coupon from your store’s coupons. Change a price in your store and the next design shows the new one.'
      )
    },
    {
      q: t('وش الصلاحيات اللي يطلبها التطبيق؟', 'What access does the app ask for?'),
      a: t(
        'قراءة فقط: بيانات المتجر الأساسية، المنتجات، العروض الخاصة، والتسويق (الكوبونات). ما نعدّل شي في متجرك، وما نطلب بيانات عملائك ولا طلباتك.',
        'Read-only: basic store details, products, special offers and marketing (coupons). We never change anything in your store, and we never ask for your customers or orders.'
      )
    },
    {
      q: t('كم الباقات وأسعارها؟', 'What are the plans and prices?'),
      a: t(
        'الأساسية: 30 تصميمًا في الشهر بـ 29 ريال شهريًا. الاحترافية: تصاميم بلا حد بـ 49 ريال شهريًا أو 490 ريال سنويًا. كل الباقات فيها تجربة مجانية 7 أيام. الأسعار بدون ضريبة القيمة المضافة، والدفع عن طريق سلة.',
        'Basic: 30 designs a month for 29 SAR a month. Pro: unlimited designs for 49 SAR a month or 490 SAR a year. Every plan starts with a 7-day free trial. Prices exclude VAT, and you pay through Salla.'
      )
    },
    {
      q: t('وش يُحسب تصميم؟', 'What counts as a design?'),
      a: t(
        'التصميم يُحسب لما تنزّله. لو نزّلت نفس التصميم مرة ثانية في نفس الشهر ما يُحسب، ونسخ نص المنشور ما يُحسب أبدًا. العدّاد يرجع من أول يوم في كل شهر (بتوقيت الرياض).',
        'A design counts when you download it. Downloading the same design again that month doesn’t count, and copying the caption never counts. The count starts again on the first day of each month (Riyadh time).'
      )
    },
    {
      q: t('كيف أرقّي باقتي أو ألغي الاشتراك؟', 'How do I change plan or cancel?'),
      a: t(
        'من صفحة التطبيق في لوحة تحكم متجرك في سلة، لأن الاشتراك والدفع كلها عن طريق سلة. لو ألغيت، تبقى باقتك شغالة لين نهاية الفترة اللي دفعتها.',
        'From the app’s page in your Salla dashboard, since subscriptions and payment go through Salla. If you cancel, your plan keeps working until the end of the period you paid for.'
      )
    },
    {
      q: t('وش يصير لبياناتي لو حذفت التطبيق؟', 'What happens to my data if I uninstall?'),
      a: t(
        'نحذف مفاتيح الوصول لمتجرك أول ما تحذف التطبيق، فما نقدر نقرأ أي شي من متجرك بعدها. ما نخزّن منتجاتك ولا صورها عندنا.',
        'We delete your store’s access keys as soon as you uninstall, so we can’t read anything from your store after that. We don’t keep copies of your products or their photos.'
      )
    },
    {
      q: t('التصميم طلع غلط أو عندي سؤال، وين أتواصل؟', 'A design looks wrong or I have a question. Who do I contact?'),
      a: t(
        'راسلنا على support@betakti.com أرسل اسم متجرك واسم المنتج، وصورة للتصميم لو تقدر.',
        'Email support@betakti.com. Send your store name, the product name and a screenshot of the design if you can.'
      )
    }
  ];
</script>

<Seo
  title={t('الأسئلة الشائعة: بطاقتي في سلة', 'FAQ: Betakti for Salla')}
  description={t(
    'أسئلة تجار سلة عن تطبيق بطاقتي - تصاميم متجرك: الباقات، الصلاحيات، والبيانات.',
    'Questions Salla merchants ask about the Betakti app: plans, access and data.'
  )}
  path="/salla/faq"
/>

<div class="max-w-2xl mx-auto px-4 sm:px-6 py-12 sm:py-20 flex flex-col gap-6">
  <header class="flex flex-col gap-3 mb-2">
    <span
      class="inline-flex items-center gap-2 text-[11px] font-medium tracking-[0.12em] uppercase text-[var(--color-muted)]"
      style="font-family: var(--font-mono);"
    >
      <span class="inline-block w-6 h-px bg-[var(--color-border-strong)]" aria-hidden="true"></span>
      {t('بطاقتي - تصاميم متجرك · سلة', 'Betakti - Store Designs · Salla')}
    </span>
    <h1
      class="text-[clamp(2rem,4.5vw,3.25rem)] font-bold leading-[1.05]"
      style="font-family: var(--font-display); letter-spacing: -0.02em;"
    >
      {t('الأسئلة الشائعة', 'Frequently asked questions')}
    </h1>
  </header>

  {#each faq as item}
    <section class="flex flex-col gap-2 pb-6 border-b border-[var(--color-border)]">
      <h2 class="text-lg md:text-xl font-bold">{item.q}</h2>
      <p class="text-base text-[var(--color-ink-2)] leading-relaxed">{item.a}</p>
    </section>
  {/each}

  <p class="text-sm text-[var(--color-muted)]">
    {t('سياسة الخصوصية', 'Privacy policy')}:
    <a href="/privacy" class="text-[var(--color-accent)] hover:underline font-medium">betakti.com/privacy</a>
  </p>
</div>
