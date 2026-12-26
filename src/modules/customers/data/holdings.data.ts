// src/modules/customers/data/holdings.data.ts
import type { Holding } from "../types/holdings.types";

export const IRANIAN_HOLDINGS: Holding[] = [
  {
    "id": "pgpic",
    "excelId": 208,
    "nameFa": "شرکت صنایع پتروشیمی خلیج فارس",
    "nameEn": "Persian Gulf Petrochemical Industries Co.",
    "companyAbbrv": "PGPIC",
    "tseSymbol": "فارس",
    "codalUrl": "https://codal.ir/CompanyReports.aspx?symbol=فارس",
    "tsetmcUrl": "http://tsetmc.com/Loader.aspx?ParTree=151311&i=65883838195688438",
    "logoUrl": "/customers/logos/208.webp",
    "establishedYear": 1389,
    "headquartersFa": "تهران- خیابان کریم‌خان زند، پلاک ۳۸",
    "officeAddressFa": "تهران- خیابان کریم‌خان زند، پلاک ۳۸",
    "officePhone": "+98-21-88309060-74",
    "website": "https://pgpic.ir",
    "descriptionFa": "شرکت صنایع پتروشیمی خلیج فارس (PGPIC) بزرگ‌ترین هلدینگ پتروشیمی ایران است که مدیریت مجتمع‌های الفین، آروماتیک، اوره، پلیمر و یوتیلیتی متمرکز در مناطق ویژه اقتصادی عسلویه و ماهشهر را بر عهده دارد.",
    "descriptionEn": "Persian Gulf Petrochemical Industries Co. (PGPIC) is the premier petrochemical conglomerate in Iran, managing key olefin, aromatic, polymer, and utility complexes in Assaluyeh and Mahshahr.",
    "subsidiaries": [
      {
        "id": "bipc",
        "nameFa": "پتروشیمی بندر امام",
        "nameEn": "Bandar Imam Petrochemical Co. (BIPC)",
        "companyAbbrv": "BIPC",
        "tseSymbol": "بندر امام",
        "industry": "پتروشیمی جامع (الفین، آروماتیک، کلرآلکالی، لاستیک)",
        "role": "قطب الفین و پلیمر ماهشهر",
        "plantLocation": "منطقه ویژه اقتصادی پتروشیمی ماهشهر",
        "products": [
          "اتیلن (الفین ۱)",
          "پروپیلن",
          "پلی‌اتیلن سبک و سنگین",
          "بنزن",
          "پلی‌بوتادین"
        ],
        "isCustomerOfEsp": true,
        "plantId": "olefin-bipc",
        "customerDirectoryId": "12",
        "logoUrl": "/customers/logos/12.webp",
        "website": "https://bipc.org.ir/"
      },
      {
        "id": "nouri",
        "nameFa": "پتروشیمی نوری (برزویه)",
        "nameEn": "Nouri Petrochemical Co.",
        "companyAbbrv": "Nouri",
        "tseSymbol": "نوری",
        "industry": "مجتمع آروماتیک",
        "role": "بزرگترین مجتمع آروماتیک",
        "plantLocation": "منطقه ویژه اقتصادی انرژی پارس - عسلویه فاز ۱",
        "products": [
          "پارا زایلین",
          "بنزن",
          "ارتو زایلین",
          "رافینیت",
          "آروماتیک سنگین"
        ],
        "isCustomerOfEsp": true,
        "plantId": "aromatic-nouri",
        "customerDirectoryId": "15",
        "logoUrl": "/customers/logos/15.webp",
        "website": "www.nopc.co"
      },
      {
        "id": "bouali",
        "nameFa": "پتروشیمی بوعلی سینا",
        "nameEn": "Bouali Sina Petrochemical Co.",
        "companyAbbrv": "BSPC",
        "tseSymbol": "بوعلی",
        "industry": "مجتمع آروماتیک",
        "role": "تامین‌کننده آروماتیک سوم ماهشهر",
        "plantLocation": "منطقه ویژه اقتصادی پتروشیمی ماهشهر",
        "products": [
          "بنزن",
          "پارا زایلین",
          "رافینیت",
          "برش‌های سنگین"
        ],
        "isCustomerOfEsp": true,
        "plantId": "aromatic-bouali",
        "customerDirectoryId": "16",
        "logoUrl": "/customers/logos/16.webp",
        "website": "www.bspc.ir"
      },
      {
        "id": "pars",
        "nameFa": "پتروشیمی پارس",
        "nameEn": "Pars Petrochemical Co.",
        "companyAbbrv": "Pars",
        "tseSymbol": "پارس",
        "industry": "استایرن منومر و اتیل بنزن",
        "role": "تولیدکننده استایرن منومر و اتیل بنزن",
        "plantLocation": "منطقه ویژه اقتصادی انرژی پارس - عسلویه",
        "products": [
          "استایرن منومر",
          "اتیل بنزن",
          "پروپان",
          "بوتان"
        ],
        "isCustomerOfEsp": true,
        "customerDirectoryId": "64",
        "logoUrl": "/customers/logos/64.webp",
        "website": "www.pgpic.ir"
      },
      {
        "id": "shgoya",
        "nameFa": "پتروشیمی شهید تندگویان",
        "nameEn": "Shahid Tondgooyan Petrochemical Co.",
        "companyAbbrv": "STPC",
        "tseSymbol": "شگویا",
        "industry": "پلی‌اتیلن ترفتالات (PET) و اسید ترفتالیک",
        "role": "تولیدکننده انحصاری PET در کشور",
        "plantLocation": "منطقه ویژه اقتصادی پتروشیمی ماهشهر",
        "products": [
          "PET گرید بطری و نساجی",
          "اسید ترفتالیک خالص (PTA)"
        ],
        "isCustomerOfEsp": true,
        "plantId": "pet-tondgooyan",
        "customerDirectoryId": "80",
        "logoUrl": "/customers/logos/80.webp",
        "website": "https://stpc.ir/"
      },
      {
        "id": "arvand",
        "nameFa": "پتروشیمی اروند",
        "nameEn": "Arvand Petrochemical Co.",
        "companyAbbrv": "Arvand",
        "tseSymbol": "اروند",
        "industry": "کلرآلکالی و پلی وینیل کلراید (PVC)",
        "role": "بزرگترین زنجیره کلر و PVC کشور",
        "plantLocation": "منطقه ویژه اقتصادی پتروشیمی ماهشهر",
        "products": [
          "سوسپانسیون PVC",
          "امولسیون PVC",
          "سود پرک و کلر مایع",
          "اتیلن دی‌کلراید"
        ],
        "isCustomerOfEsp": true,
        "plantId": "pvc-arvand",
        "customerDirectoryId": "9",
        "logoUrl": "/customers/logos/09.webp",
        "website": "www.arvandpvc.ir"
      },
      {
        "id": "mobin",
        "nameFa": "مبین انرژی خلیج فارس",
        "nameEn": "Mobin Energy Persian Gulf Co.",
        "companyAbbrv": "Mobin",
        "tseSymbol": "مبین",
        "industry": "یوتیلیتی متمرکز فرآیندی",
        "role": "تامین‌کننده سرویس‌های جانبی فاز ۱ عسلویه",
        "plantLocation": "منطقه ویژه اقتصادی انرژی پارس - عسلویه فاز ۱",
        "products": [
          "برق",
          "بخار صنعتی",
          "آب خنک‌کننده دریا",
          "هوای فشرده ابزار دقیق",
          "نیتروژن و اکسیژن"
        ],
        "isCustomerOfEsp": true,
        "plantId": "utility-mobin",
        "customerDirectoryId": "58",
        "logoUrl": "/customers/logos/58.webp",
        "website": "www.mobinec.ir"
      },
      {
        "id": "fajr",
        "nameFa": "فجر انرژی خلیج فارس",
        "nameEn": "Fajr Energy Persian Gulf Co.",
        "companyAbbrv": "Fajr",
        "tseSymbol": "بفجر",
        "industry": "یوتیلیتی متمرکز فرآیندی",
        "role": "تامین‌کننده مرکزی سرویس‌های جانبی ماهشهر",
        "plantLocation": "منطقه ویژه اقتصادی پتروشیمی ماهشهر",
        "products": [
          "برق نیروگاهی",
          "بخار پرفشار",
          "آب RO و DM",
          "هوای فرآیندی",
          "گازهای صنعتی"
        ],
        "isCustomerOfEsp": true,
        "plantId": "utility-fajr",
        "customerDirectoryId": "crm_2972",
        "website": "https://fepco.ir",
        "logoUrl": "/customers/logos/sub_fajr.svg"
      },
      {
        "id": "gachsaran",
        "nameFa": "پتروشیمی گچساران",
        "nameEn": "Gachsaran Petrochemical Co.",
        "companyAbbrv": "GPC",
        "industry": "واحد الفین اتان کراکر",
        "role": "تامین اتیلن خط لوله دنا",
        "plantLocation": "استان کهگیلویه و بویراحمد - گچساران",
        "products": [
          "اتیلن (۱ میلیون تن)",
          "برش C3+"
        ],
        "isCustomerOfEsp": true,
        "customerDirectoryId": "26",
        "logoUrl": "/customers/logos/26.webp",
        "website": "www.gpetroc.ir"
      },
      {
        "id": "karun",
        "nameFa": "پتروشیمی کارون",
        "nameEn": "Karun Petrochemical Co.",
        "companyAbbrv": "KPC",
        "industry": "ایزوسیانات‌ها و پلی‌یورتان",
        "role": "نخستین تولیدکننده TDI و MDI در خاورمیانه",
        "plantLocation": "منطقه ویژه اقتصادی پتروشیمی ماهشهر",
        "products": [
          "تولوئن دی‌ایزوسیانات (TDI)",
          "متیلن دی‌فنیل دی‌ایزوسیانات (MDI)",
          "آنیلین"
        ],
        "isCustomerOfEsp": true,
        "customerDirectoryId": "37",
        "logoUrl": "/customers/logos/37.webp",
        "website": "https://krnpc.ir/"
      },
      {
        "id": "bidboland",
        "nameFa": "پالایش گاز بیدبلند خلیج فارس",
        "nameEn": "Bidboland Persian Gulf Gas Refining Co.",
        "companyAbbrv": "Bidboland",
        "industry": "پالایش و تفکیک گازهای همراه و فلر",
        "role": "تامین‌کننده خوراک غنی متان، اتان و میعانات مجتمع‌ها",
        "plantLocation": "بهبهان، خوزستان",
        "products": [
          "اتان (خوراک الفین‌ها)",
          "پروپان",
          "بوتان",
          "میعانات گازی C5+"
        ],
        "isCustomerOfEsp": true,
        "customerDirectoryId": "151",
        "logoUrl": "/customers/logos/151.webp",
        "website": "www.pgbidboland.ir"
      }
    ],
    "tags": [
      "پتروشیمی",
      "خلیج فارس",
      "الفین",
      "آروماتیک",
      "بورس تهران",
      "فارس"
    ]
  },
  {
    "id": "tappico",
    "excelId": 207,
    "nameFa": "شرکت سرمایه‌گذاری نفت، گاز و پتروشیمی تامین (تاپیکو)",
    "nameEn": "Tappico (Tamin Petroleum & Petrochemical Investment Co.)",
    "companyAbbrv": "TAPPICO",
    "tseSymbol": "تاپیکو",
    "codalUrl": "https://codal.ir/CompanyReports.aspx?symbol=تاپیکو",
    "tsetmcUrl": "http://tsetmc.com/Loader.aspx?ParTree=151311&i=25482312678125432",
    "logoUrl": "/customers/logos/207.webp",
    "establishedYear": 1381,
    "headquartersFa": "تهران، خیابان پاسداران، ابتدای خیابان اختیاریه جنوبی، نبش خیابان ارم چهارم",
    "officeAddressFa": "تهران، خیابان پاسداران، ابتدای خیابان اختیاریه جنوبی، نبش خیابان ارم چهارم، شرکت سرمایه‌گذاری نفت و گاز و پتروشیمی تأمین (تاپیکو)",
    "officePhone": "+98-21-42575000",
    "website": "https://www.tappico.com",
    "descriptionFa": "شرکت سرمایه‌گذاری نفت و گاز و پتروشیمی تامین (تاپیکو) از بزرگ‌ترین هلدینگ‌های چندرشته‌ای صنعت نفت و گاز و پتروشیمی کشور و بازوی اصلی شرکت سرمایه‌گذاری تامین اجتماعی (شستا) در حوزه انرژی است.",
    "descriptionEn": "Tappico is the primary energy, oil, gas, and petrochemical investment arm of SHASTA, holding major stakes in refineries, chemical complexes, and downstream producers.",
    "subsidiaries": [
      {
        "id": "sharak",
        "nameFa": "پتروشیمی شازند (اراک)",
        "nameEn": "Shazand Petrochemical Co. (ARPC)",
        "companyAbbrv": "ARPC",
        "tseSymbol": "شاراک",
        "industry": "الفین پایه نفتا و پلیمر",
        "role": "بزرگترین مجتمع پایه مایع کشور",
        "plantLocation": "اراک، کیلومتر ۲۲ جاده بروجرد",
        "products": [
          "پلی‌اتیلن سنگین و سبک خطی",
          "پلی‌پروپیلن",
          "اکسید اتیلن",
          "وینیل استات",
          "اتانول آمین‌ها"
        ],
        "isCustomerOfEsp": true,
        "plantId": "olefin-sharak",
        "customerDirectoryId": "73",
        "logoUrl": "/customers/logos/73.webp",
        "website": "https://www.arpc.ir/"
      },
      {
        "id": "fanavaran",
        "nameFa": "پتروشیمی فن‌آوران",
        "nameEn": "Fanavaran Petrochemical Co.",
        "companyAbbrv": "FPC",
        "tseSymbol": "شفن",
        "industry": "متانول و اسید استیک",
        "role": "تامین‌کننده متانول و اسید استیک",
        "plantLocation": "منطقه ویژه اقتصادی پتروشیمی ماهشهر",
        "products": [
          "متانول",
          "اسید استیک",
          "مونواکسید کربن"
        ],
        "isCustomerOfEsp": true,
        "plantId": "methanol-fanavaran",
        "customerDirectoryId": "23",
        "logoUrl": "/customers/logos/23.webp",
        "website": "https://www.fnpetro.ir"
      },
      {
        "id": "ghadir",
        "nameFa": "پتروشیمی غدیر",
        "nameEn": "Ghadir Petrochemical Co.",
        "companyAbbrv": "GPC",
        "tseSymbol": "شغدیر",
        "industry": "تولید رزین PVC و وینیل کلراید",
        "role": "تولیدکننده PVC گرید S65",
        "plantLocation": "منطقه ویژه اقتصادی پتروشیمی ماهشهر",
        "products": [
          "پلی وینیل کلراید (PVC)",
          "وینیل کلراید منومر (VCM)"
        ],
        "isCustomerOfEsp": true,
        "plantId": "pvc-ghadir",
        "customerDirectoryId": "86",
        "logoUrl": "/customers/logos/86.webp",
        "website": "www.gpc.ir"
      },
      {
        "id": "khorasan",
        "nameFa": "پتروشیمی خراسان",
        "nameEn": "Khorasan Petrochemical Co.",
        "companyAbbrv": "KHPC",
        "tseSymbol": "خراسان",
        "industry": "اوره، آمونیاک و ملامین",
        "role": "بزرگترین قطب کود شیمیایی شمال شرق کشور",
        "plantLocation": "بجنورد، کیلومتر ۱۷ جاده بجنورد - شیروان",
        "products": [
          "اوره گرانول",
          "آمونیاک",
          "کریستال ملامین"
        ],
        "isCustomerOfEsp": true,
        "plantId": "urea-khorasan",
        "customerDirectoryId": "42",
        "logoUrl": "/customers/logos/42.webp",
        "website": "https://www.khpc.ir/"
      },
      {
        "id": "abadan",
        "nameFa": "پتروشیمی آبادان",
        "nameEn": "Abadan Petrochemical Co.",
        "companyAbbrv": "Abadan",
        "tseSymbol": "شپترو",
        "industry": "PVC و DDB",
        "role": "نخستین پتروشیمی کشور (تاسیس ۱۳۴۷)",
        "plantLocation": "آبادان، خوزستان",
        "products": [
          "PVC گرید S و E",
          "دودسیل بنزن (DDB)",
          "سود سوزآور"
        ],
        "isCustomerOfEsp": true,
        "plantId": "pvc-abadan",
        "customerDirectoryId": "1",
        "logoUrl": "/customers/logos/01.webp",
        "website": "https://www.abadan-petro.com/"
      },
      {
        "id": "pgr-star",
        "nameFa": "پالایش نفت ستاره خلیج فارس",
        "nameEn": "Persian Gulf Star Oil Co.",
        "companyAbbrv": "PGSOC",
        "industry": "مگا پالایشگاه میعانات گازی",
        "role": "بزرگترین پالایشگاه میعانات گازی جهان",
        "plantLocation": "بندرعباس، هرمزگان",
        "products": [
          "بنزین یورو ۵",
          "گازوئیل یورو ۵",
          "سوخت جت",
          "گاز مایع LPG"
        ],
        "isCustomerOfEsp": true,
        "plantId": "refinery-star",
        "customerDirectoryId": "158",
        "logoUrl": "/customers/logos/158.webp",
        "website": "https://www.pgsoc.ir"
      },
      {
        "id": "pasargad-oil",
        "nameFa": "نفت پاسارگاد",
        "nameEn": "Pasargad Oil Co.",
        "companyAbbrv": "Pasargad",
        "tseSymbol": "شپاس",
        "industry": "تولید قیر صنعتی و جاده‌ای",
        "role": "بزرگترین تولیدکننده و صادرکننده قیر خاورمیانه",
        "plantLocation": "تهران، آبادان، بندرعباس، تبریز، اراک و شیراز",
        "products": [
          "قیر نفوذی",
          "قیر عملکردی PG",
          "قیر امولسیون و محلول"
        ],
        "isCustomerOfEsp": true,
        "customerDirectoryId": "869",
        "website": "https://www.pasargadoil.com",
        "logoUrl": "/customers/logos/sub_pasargad-oil.webp"
      },
      {
        "id": "iranol",
        "nameFa": "نفت ایرانول",
        "nameEn": "Iranol Oil Co.",
        "companyAbbrv": "Iranol",
        "tseSymbol": "شرانل",
        "industry": "روغن پایه و روانکارهای فوق‌پیشرفته",
        "role": "تولیدکننده برتر روغن موتور و روانکار صنعتی",
        "plantLocation": "پالایشگاه روغن‌سازی تهران و آبادان",
        "products": [
          "روغن پایه پارافینیک SN",
          "روغن‌های موتوری بنزینی و دیزلی",
          "روانکار صنعتی",
          "اسلاک واکس"
        ],
        "isCustomerOfEsp": true,
        "customerDirectoryId": "crm_3630",
        "website": "https://iranol.ir",
        "logoUrl": "/customers/logos/sub_iranol.webp"
      }
    ],
    "tags": [
      "تاپیکو",
      "شستا",
      "نفت و گاز",
      "پتروشیمی",
      "روانکار",
      "بورس تهران"
    ]
  },
  {
    "id": "parsan",
    "excelId": 210,
    "nameFa": "گروه گسترش نفت و گاز پارسیان (پارسان)",
    "nameEn": "Parsian Oil & Gas Dev. Group",
    "companyAbbrv": "POGDC",
    "tseSymbol": "پارسان",
    "codalUrl": "https://codal.ir/CompanyReports.aspx?symbol=پارسان",
    "tsetmcUrl": "http://tsetmc.com/Loader.aspx?ParTree=151311&i=33994783789012456",
    "logoUrl": "/customers/logos/210.webp",
    "establishedYear": 1386,
    "headquartersFa": "تهران، خیابان شریعتی، پل رومی ورودی الهیه، مقابل کوچه مبشر، پلاک ۴۱",
    "officeAddressFa": "تهران، خیابان شریعتی، پل رومی ورودی الهیه، مقابل کوچه مبشر، پلاک ۴۱",
    "officePhone": "+98-21-78329000",
    "website": "https://www.pogdc.com",
    "descriptionFa": "گروه گسترش نفت و گاز پارسیان (پارسان) هلدینگ تخصصی صنعت نفت، گاز، پتروشیمی و پالایش شرکت سرمایه‌گذاری غدیر است که زنجیره ارزش تولید اوره، آمونیاک، متانول و پالایش نفت را در اختیار دارد.",
    "descriptionEn": "Parsian Oil & Gas Development Group (POGDC) is the specialized energy conglomerate of Ghadir Investment, managing major urea, ammonia, methanol, and refinery complexes.",
    "subsidiaries": [
      {
        "id": "pardis",
        "nameFa": "پتروشیمی پردیس",
        "nameEn": "Pardis Petrochemical Co.",
        "companyAbbrv": "Pardis",
        "tseSymbol": "شپدیس",
        "industry": "اوره و آمونیاک (فاز ۱ و ۲ و ۳)",
        "role": "بزرگترین مجتمع تولیدکننده اوره و آمونیاک خاورمیانه",
        "plantLocation": "منطقه ویژه اقتصادی انرژی پارس - عسلویه فاز ۱",
        "products": [
          "اوره گرانول کشاورزی",
          "آمونیاک مایع صنعتی"
        ],
        "isCustomerOfEsp": true,
        "plantId": "urea-pardis",
        "customerDirectoryId": "62",
        "logoUrl": "/customers/logos/62.webp",
        "website": "https://www.paupc.ir/"
      },
      {
        "id": "zagros",
        "nameFa": "پتروشیمی زاگرس",
        "nameEn": "Zagros Petrochemical Co.",
        "companyAbbrv": "Zagros",
        "tseSymbol": "زاگرس",
        "industry": "متانول مقیاس جهانی",
        "role": "بزرگترین تولیدکننده متانول در جهان در یک سایت",
        "plantLocation": "منطقه ویژه اقتصادی انرژی پارس - عسلویه فاز ۱",
        "products": [
          "متانول گرید AA صنعتی"
        ],
        "isCustomerOfEsp": true,
        "plantId": "methanol-zagros",
        "customerDirectoryId": "82",
        "logoUrl": "/customers/logos/82.webp",
        "website": "https://www.zpcir.com/"
      },
      {
        "id": "shiraz-petro",
        "nameFa": "پتروشیمی شیراز",
        "nameEn": "Shiraz Petrochemical Co.",
        "companyAbbrv": "SPC",
        "tseSymbol": "شیراز",
        "industry": "کودهای شیمیایی و نیتروژن",
        "role": "کهن‌ترین پتروشیمی ایران (تاسیس ۱۳۳۸)",
        "plantLocation": "مرودشت، کیلومتر ۵ جاده سد درودزن",
        "products": [
          "اوره گرانول و پریل",
          "نیترات آمونیوم",
          "اسید نیتریک",
          "متانول"
        ],
        "isCustomerOfEsp": true,
        "plantId": "urea-shiraz",
        "customerDirectoryId": "75",
        "logoUrl": "/customers/logos/75.webp",
        "website": "https://www.spc.co.ir/"
      },
      {
        "id": "kermanshah-petro",
        "nameFa": "صنایع پتروشیمی کرمانشاه",
        "nameEn": "Kermanshah Petrochemical Industries Co.",
        "companyAbbrv": "KPIC",
        "tseSymbol": "کرماشا",
        "industry": "اوره و آمونیاک غرب کشور",
        "role": "تامین‌کننده کود شیمیایی غرب و شمال غرب",
        "plantLocation": "کرمانشاه، کیلومتر ۴ جاده هرسین",
        "products": [
          "اوره گرانول",
          "آمونیاک"
        ],
        "isCustomerOfEsp": true,
        "plantId": "urea-kermanshah",
        "customerDirectoryId": "39",
        "logoUrl": "/customers/logos/39.webp",
        "website": "https://www.kpic.ir/"
      },
      {
        "id": "tabriz-petro",
        "nameFa": "پتروشیمی تبریز",
        "nameEn": "Tabriz Petrochemical Co.",
        "companyAbbrv": "TPC",
        "industry": "الفین، پلیمرهای استایرنی و لاستیک",
        "role": "تولیدکننده پلیمرهای مهندسی استایرنی",
        "plantLocation": "تبریز، مجاورت پالایشگاه تبریز",
        "products": [
          "پلی‌استایرن معمولی GPPS",
          "پلی‌استایرن مقاوم HIPS",
          "پلی‌استایرن انبساطی EPS",
          "ABS"
        ],
        "isCustomerOfEsp": true,
        "plantId": "olefin-tabriz",
        "customerDirectoryId": "78",
        "logoUrl": "/customers/logos/78.webp",
        "website": "www.tpco.ir"
      },
      {
        "id": "tabriz-refinery",
        "nameFa": "پالایش نفت تبریز",
        "nameEn": "Tabriz Oil Refining Co.",
        "companyAbbrv": "TORC",
        "tseSymbol": "شبریز",
        "industry": "پالایش نفت خام و تولید سوخت",
        "role": "تامین‌کننده سوخت استاندارد شمال غرب کشور",
        "plantLocation": "تبریز، کیلومتر ۱۵ جاده آذرشهر",
        "products": [
          "بنزین یورو ۵",
          "گازوئیل یورو ۵",
          "نفت سفید",
          "سوخت هوایی ATK",
          "گوگرد"
        ],
        "isCustomerOfEsp": true,
        "plantId": "refinery-tabriz",
        "customerDirectoryId": "135",
        "logoUrl": "/customers/logos/135.webp",
        "website": "https://www.tbzrefinery.co.ir/"
      },
      {
        "id": "shiraz-refinery",
        "nameFa": "پالایش نفت شیراز",
        "nameEn": "Shiraz Oil Refining Co.",
        "companyAbbrv": "SORC",
        "tseSymbol": "شراز",
        "industry": "پالایش نفت خام",
        "role": "تامین فرآورده‌های نفتی جنوب کشور",
        "plantLocation": "شیراز، کیلومتر ۲۰ جاده اصفهان",
        "products": [
          "بنزین موتور",
          "نفت گاز",
          "قیر پالایشگاهی",
          "حلال‌های صنعتی"
        ],
        "isCustomerOfEsp": true,
        "customerDirectoryId": "134",
        "logoUrl": "/customers/logos/134.webp",
        "website": "https://sorc.ir/"
      }
    ],
    "tags": [
      "پارسان",
      "غدیر",
      "اوره",
      "آمونیاک",
      "متانول",
      "پالایشگاه",
      "بورس"
    ]
  },
  {
    "id": "bakhtar",
    "excelId": 209,
    "nameFa": "شرکت گروه پتروشیمی باختر",
    "nameEn": "Bakhtar Group Co.",
    "companyAbbrv": "BGPC",
    "tseSymbol": "باختر",
    "logoUrl": "/customers/logos/209.webp",
    "establishedYear": 1383,
    "headquartersFa": "تهران - بزرگراه اشرفی اصفهانی - چهار راه پونک - بلوار فلاح زاده پلاک 40 طبقه 5",
    "officeAddressFa": "تهران - بزرگراه اشرفی اصفهانی - چهار راه پونک - بلوار فلاح زاده پلاک 40 طبقه 5 ، کدپستی 1469643841",
    "officePhone": "+98-21-49239000",
    "postalCode": "1469643841",
    "website": "https://bakhtargroup.com",
    "descriptionFa": "شرکت گروه پتروشیمی باختر بزرگ‌ترین هلدینگ پتروشیمی خصوصی ایران و متولی خط لوله اتیلن غرب است که مجتمع‌های تولید الفین و پلی‌الفین غرب کشور را مدیریت می‌نماید.",
    "descriptionEn": "Bakhtar Petrochemical Group (BGPC) is Iran's premier private petrochemical holding and the operator of the Western Ethylene Pipeline, overseeing integrated polyolefin plants across western provinces.",
    "subsidiaries": [
      {
        "id": "kavian",
        "nameFa": "پتروشیمی کاویان (الفین ۱۱)",
        "nameEn": "Kavian Petrochemical Co.",
        "companyAbbrv": "Kavian",
        "industry": "مگا الفین اتان کراکر (فاز ۱ و ۲)",
        "role": "مادر و تغذیه‌کننده خط لوله اتیلن غرب",
        "plantLocation": "منطقه ویژه اقتصادی انرژی پارس - عسلویه فاز ۲",
        "products": [
          "اتیلن پلیمری گرید خلوص بالا"
        ],
        "isCustomerOfEsp": true,
        "plantId": "olefin-kavian",
        "customerDirectoryId": "38",
        "logoUrl": "/customers/logos/38.webp",
        "website": "www.petrokavian.com"
      },
      {
        "id": "lorestan",
        "nameFa": "پتروشیمی لرستان",
        "nameEn": "Lorestan Petrochemical Co.",
        "companyAbbrv": "LPC",
        "industry": "پلی‌اتیلن سنگین و سبک خطی",
        "role": "تولیدکننده پلی‌اتیلن مسیر غرب",
        "plantLocation": "خرم‌آباد، کیلومتر ۱۲ جاده کوهدشت",
        "products": [
          "LLDPE",
          "HDPE",
          "پروپیلن و ۱-بوتن"
        ],
        "isCustomerOfEsp": true,
        "plantId": "pe-lorestan",
        "customerDirectoryId": "48",
        "logoUrl": "/customers/logos/48.webp",
        "website": "www.lpc.co.ir"
      },
      {
        "id": "mahabad",
        "nameFa": "پتروشیمی مهاباد",
        "nameEn": "Mahabad Petrochemical Co.",
        "companyAbbrv": "MPC",
        "industry": "پلی‌اتیلن سنگین و خطی (LLDPE/HDPE)",
        "role": "قطب پلیمر شمال غرب",
        "plantLocation": "مهاباد، کیلومتر ۱۵ جاده ارومیه",
        "products": [
          "پلی‌اتیلن سنگین لوله و فیلم",
          "LLDPE",
          "بوتن-۱"
        ],
        "isCustomerOfEsp": true,
        "plantId": "pe-mahabad",
        "customerDirectoryId": "49",
        "logoUrl": "/customers/logos/49.webp",
        "website": "www.mapc.ir"
      },
      {
        "id": "kordestan",
        "nameFa": "پتروشیمی کردستان",
        "nameEn": "Kordestan Petrochemical Co.",
        "companyAbbrv": "KPC",
        "industry": "پلی‌اتیلن سبک (LDPE)",
        "role": "تولیدکننده پلی‌اتیلن سبک گرید لوله‌ای با فناوری فشار بالا",
        "plantLocation": "سنندج، کیلومتر ۵ جاده دیواندره",
        "products": [
          "LDPE گرید فیلم سنگین و سبک"
        ],
        "isCustomerOfEsp": true,
        "plantId": "pe-kordestan",
        "customerDirectoryId": "119",
        "logoUrl": "/customers/logos/119.webp",
        "website": "https://www.kordestanpc.com"
      },
      {
        "id": "polymer-kermanshah",
        "nameFa": "پلیمر کرمانشاه",
        "nameEn": "Kermanshah Polymer Co.",
        "companyAbbrv": "KPC",
        "industry": "پلی‌اتیلن سنگین سبک‌ساز",
        "role": "تولیدکننده گرید‌های بادی و فیلم",
        "plantLocation": "کرمانشاه، شهرک صنعتی فرامان",
        "products": [
          "HDPE پایپ و تزریقی"
        ],
        "isCustomerOfEsp": true,
        "plantId": "pe-kermanshah",
        "customerDirectoryId": "40",
        "logoUrl": "/customers/logos/40.webp",
        "website": "www.krpc.ir"
      },
      {
        "id": "miandoab",
        "nameFa": "پتروشیمی میاندوآب",
        "nameEn": "Miandoab Petrochemical Co.",
        "companyAbbrv": "MPC",
        "industry": "پلی‌اتیلن سنگین (HDPE)",
        "role": "آخرین حلقه الفین خط غرب",
        "plantLocation": "میاندوآب، آذربایجان غربی",
        "products": [
          "HDPE گرید بادی و لوله"
        ],
        "isCustomerOfEsp": true,
        "plantId": "pe-miandoab",
        "customerDirectoryId": "56",
        "logoUrl": "/customers/logos/56.webp"
      }
    ],
    "tags": [
      "باختر",
      "اتیلن غرب",
      "الفین",
      "پلی‌اتیلن",
      "کاویان",
      "خصوصی"
    ]
  },
  {
    "id": "saba-energy",
    "nameFa": "شرکت سرمایه‌گذاری صندوق بازنشستگی کشوری (صبا انرژی)",
    "nameEn": "Civil Servants Pension Fund Energy Holding (Saba Energy)",
    "companyAbbrv": "SABA",
    "tseSymbol": "وصبا",
    "codalUrl": "https://codal.ir/CompanyReports.aspx?symbol=وصبا",
    "tsetmcUrl": "http://tsetmc.com/Loader.aspx?ParTree=151311&i=56983212879541235",
    "logoUrl": "/customers/logos/saba.webp",
    "establishedYear": 1367,
    "headquartersFa": "تهران، طرشت، تقاطع بلوار صالحی و بلوار اکبری، برج فناوری شریف، واحد ۳۰۱",
    "officeAddressFa": "تهران، طرشت، تقاطع بلوار صالحی و بلوار اکبری، برج فناوری شریف، واحد ۳۰۱",
    "officePhone": "+98-21-91071092",
    "website": "https://www.sabaenergy.ir",
    "descriptionFa": "هلدینگ صبا انرژی بازوی تخصصی سرمایه‌گذاری صندوق بازنشستگی کشوری در حوزه انرژی، پتروشیمی، پالایش و فولاد است و مالکیت سهام عمده پتروشیمی جم و فولاد اکسین را داراست.",
    "descriptionEn": "Saba Energy is the specialized energy and industrial holding of the Civil Servants Pension Fund, with strategic controlling assets in Jam Petrochemical, JPPC, and heavy industry.",
    "subsidiaries": [
      {
        "id": "jam-petro",
        "nameFa": "پتروشیمی جم (الفین ۱۰)",
        "nameEn": "Jam Petrochemical Co.",
        "companyAbbrv": "JPC",
        "tseSymbol": "جم",
        "industry": "مگا الفین گازی و مایع و پلیمرها",
        "role": "بزرگترین واحد الفین الفین‌های گازی و مایع",
        "plantLocation": "منطقه ویژه اقتصادی انرژی پارس - عسلویه فاز ۱",
        "products": [
          "اتیلن (الفین ۱۰)",
          "پروپیلن",
          "HDPE",
          "LLDPE",
          "بوتادین",
          "۱-بوتن"
        ],
        "isCustomerOfEsp": true,
        "plantId": "olefin-jam",
        "customerDirectoryId": "34",
        "logoUrl": "/customers/logos/34.webp",
        "website": "https://www.jpcomplex.ir/"
      },
      {
        "id": "jppc",
        "nameFa": "پلی‌پروپیلن جم (JPPC)",
        "nameEn": "Jam Polypropylene Co.",
        "companyAbbrv": "JPPC",
        "tseSymbol": "جم پیلن",
        "industry": "پلی‌پروپیلن و هموپلیمر/کوپلیمر",
        "role": "تولیدکننده پیشتاز انواع گریدهای پلی‌پروپیلن",
        "plantLocation": "منطقه ویژه اقتصادی انرژی پارس - عسلویه فاز ۱",
        "products": [
          "پلی‌پروپیلن هموپلیمر",
          "پلی‌پروپیلن کوپلیمر ضربه‌پذیر",
          "کوپلیمر رندوم"
        ],
        "isCustomerOfEsp": true,
        "plantId": "pp-jppc",
        "customerDirectoryId": "sub_jppc",
        "website": "https://www.jppc.ir",
        "logoUrl": "/customers/logos/sub_jppc.webp"
      },
      {
        "id": "mis-petro",
        "nameFa": "صنایع پتروشیمی مسجد سلیمان",
        "nameEn": "Masjed Soleyman Petrochemical Co.",
        "companyAbbrv": "MISPC",
        "industry": "اوره و آمونیاک",
        "role": "تولیدکننده اوره و آمونیاک شمال خوزستان",
        "plantLocation": "مسجد سلیمان، منطقه زیلایی",
        "products": [
          "اوره گرانول کشاورزی",
          "آمونیاک بدون آب"
        ],
        "isCustomerOfEsp": true,
        "plantId": "urea-mis",
        "customerDirectoryId": "53",
        "logoUrl": "/customers/logos/53.webp",
        "website": "www.misipcc.com"
      },
      {
        "id": "oxin-steel",
        "nameFa": "فولاد اکسین خوزستان",
        "nameEn": "Oxin Steel Khuzestan Co.",
        "companyAbbrv": "Oxin",
        "industry": "فولادهای آلیاژی عریض",
        "role": "تولیدکننده ورق‌های عریض لوله‌های انتقال گاز ترش نفت و گاز",
        "plantLocation": "اهواز، خوزستان",
        "products": [
          "ورق‌های آلیاژی API",
          "ورق‌های مخازن تحت فشار"
        ],
        "isCustomerOfEsp": true,
        "customerDirectoryId": "1766",
        "logoUrl": "/customers/logos/1766.webp",
        "website": "www.oxinsteel.ir"
      }
    ],
    "tags": [
      "صبا انرژی",
      "صندوق بازنشستگی",
      "جم",
      "پلی‌پروپیلن",
      "بورس"
    ],
    "postalCode": "1459965136"
  },
  {
    "id": "mapna",
    "nameFa": "گروه مپنا (مدیریت پروژه‌های نیروگاهی ایران)",
    "nameEn": "MAPNA Group",
    "companyAbbrv": "MAPNA",
    "tseSymbol": "رمپنا",
    "codalUrl": "https://codal.ir/CompanyReports.aspx?symbol=رمپنا",
    "tsetmcUrl": "http://tsetmc.com/Loader.aspx?ParTree=151311&i=65883838195688499",
    "logoUrl": "/customers/logos/mapna.webp",
    "establishedYear": 1372,
    "headquartersFa": "تهران، بلوار میرداماد، پلاک ۲۳۱",
    "officeAddressFa": "تهران، بلوار میرداماد، پلاک ۲۳۱",
    "officePhone": "+98-21-22908580-99",
    "website": "https://mapnagroup.com",
    "descriptionFa": "گروه مپنا بنگاه بزرگ صنعتی و مهندسی ایران در حوزه احداث نیروگاه‌های حرارتی و تجدیدپذیر، پروژه‌های نفت و گاز، پالایشگاه، خطوط لوله و ساخت تجهیزات سنگین صنعتی (توربین، بویلر و کمپرسور) است.",
    "descriptionEn": "MAPNA Group is Iran's leading industrial and engineering enterprise executing utility power plants, oil and gas EPC projects, and manufacturing process turbines, boilers, and compressors.",
    "subsidiaries": [
      {
        "id": "tuga",
        "nameFa": "شرکت مهندسی و ساخت توربین مپنا (توگا)",
        "nameEn": "MAPNA Turbine Engineering & Manufacturing (TUGA)",
        "companyAbbrv": "TUGA",
        "industry": "توربین‌های گاز و بخار و کمپرسورهای فرآیندی",
        "role": "طراح و سازنده توربین‌های سنگین و توربوکمپرسورهای صنایع نفت و گاز",
        "plantLocation": "فردیس کرج، البرز",
        "products": [
          "توربین گاز صنعتی",
          "توربین بخار نیروگاهی",
          "کمپرسورهای سانتریفیوژ نفت و گاز"
        ],
        "isCustomerOfEsp": true,
        "customerDirectoryId": "sub_tuga",
        "website": "http://www.mapnaturbine.com"
      },
      {
        "id": "mapna-oil-gas",
        "nameFa": "توسعه نفت و گاز مپنا (OGDC)",
        "nameEn": "MAPNA Oil & Gas Development Co.",
        "companyAbbrv": "MAPNA OG",
        "industry": "پیمانکاری عمومی EPC مگاپروژه‌های نفت، گاز و پتروشیمی",
        "role": "بازوی توسعه نفت، پالایش و پتروشیمی مپنا",
        "plantLocation": "تهران / عسلویه / خوزستان",
        "products": [
          "احداث پالایشگاه",
          "توسعه میادین گازی",
          "واحدهای یوتیلیتی"
        ],
        "isCustomerOfEsp": true,
        "customerDirectoryId": "sub_mapna-oil-gas",
        "website": "https://ogdc.mapnagroup.com",
        "logoUrl": "/customers/logos/sub_mapna-oil-gas.webp"
      },
      {
        "id": "mapna-boiler",
        "nameFa": "مهندسی و ساخت بویلر و تجهیزات مپنا",
        "nameEn": "MAPNA Boiler and Equipment Engineering & Manufacturing",
        "companyAbbrv": "MAPNA Boiler",
        "industry": "بویلرهای بازیاب حرارتی HRSG و صنعتی",
        "role": "سازنده بویلرهای فوق‌پیشرفته نیروگاهی و پالایشگاهی",
        "plantLocation": "کرج، البرز",
        "products": [
          "بویلر بازیاب حرارتی HRSG",
          "بویلر فایرتیوب و واترتیوب فرآیندی"
        ],
        "isCustomerOfEsp": true,
        "customerDirectoryId": "352",
        "logoUrl": "/customers/logos/352_hq.webp",
        "website": "https://mapnabe.com/"
      }
    ],
    "tags": [
      "مپنا",
      "توربین",
      "نیروگاه",
      "نفت و گاز",
      "EPC",
      "بورس"
    ]
  },
  {
    "id": "ahdaf",
    "excelId": 211,
    "nameFa": "شرکت سرمایه‌گذاری اهداف",
    "nameEn": "Ahdaf Investment Co.",
    "companyAbbrv": "AHDAF",
    "logoUrl": "/customers/logos/211.webp",
    "establishedYear": 1379,
    "headquartersFa": "تهران، میدان ونک، خیابان ملاصدرا، خیابان شهید شیرازی شمالی، خیابان دانشور شرقی، پلاک ۵۱",
    "officeAddressFa": "تهران، میدان ونک، خیابان ملاصدرا، خیابان شهید شیرازی شمالی، خیابان دانشور شرقی، پلاک ۵۱",
    "officePhone": "+98-21-88614324-5",
    "website": "https://ahdafco.ir",
    "descriptionFa": "شرکت سرمایه‌گذاری اهداف بازوی اقتصادی و سرمایه‌گذاری صندوق‌های بازنشستگی، پس‌انداز و رفاه کارکنان صنعت نفت در پروژه‌های بالادستی، پتروپالایشگاهی و روانکارهای کشور است.",
    "descriptionEn": "Ahdaf Investment Co. operates as the primary strategic investment vehicle of the Oil Personnel Pension Fund, backing key petrochemical, refining, and EPC infrastructure.",
    "subsidiaries": [
      {
        "id": "ahdaf-sub-26",
        "nameFa": "پتروشیمی تابان فردا",
        "nameEn": "Taban Farda Petrochemical Co.",
        "industry": "پتروشیمی",
        "logoUrl": "/customers/logos/ahdaf_sub_26.webp",
        "isCustomerOfEsp": true,
        "customerDirectoryId": "sub_ahdaf-sub-26"
      },
      {
        "id": "ahdaf-sub-25",
        "nameFa": "شرکت پتروشیمی آلای مهستان",
        "nameEn": "Alay Mahestan Petrochemical Co.",
        "industry": "پتروشیمی",
        "logoUrl": "/customers/logos/ahdaf_sub_25.webp",
        "isCustomerOfEsp": true,
        "customerDirectoryId": "2",
        "website": "www.ampc-co.com"
      },
      {
        "id": "ahdaf-sub-24",
        "nameFa": "صنایع روغن‌سازی اهداف",
        "nameEn": "Ahdaf Oil Refining Industries",
        "industry": "روانکار و روغن صنعتی",
        "logoUrl": "/customers/logos/ahdaf_sub_24.webp",
        "isCustomerOfEsp": true,
        "customerDirectoryId": "sub_ahdaf-sub-24"
      },
      {
        "id": "ahdaf-sub-23",
        "nameFa": "توسعه خدمات شایستگان اهداف",
        "nameEn": "Shayestegan Ahdaf Services Dev.",
        "industry": "خدمات فنی و بازرگانی",
        "logoUrl": "/customers/logos/ahdaf_sub_23.webp",
        "isCustomerOfEsp": true,
        "customerDirectoryId": "sub_ahdaf-sub-23",
        "website": "https://ahdafcvc.com"
      },
      {
        "id": "ahdaf-sub-22",
        "nameFa": "شرکت نگین مهستان کنگان",
        "nameEn": "Negin Mahestan Kangan Co.",
        "industry": "پتروشیمی و انرژی",
        "logoUrl": "/customers/logos/ahdaf_sub_22.webp",
        "isCustomerOfEsp": true,
        "customerDirectoryId": "60"
      },
      {
        "id": "ahdaf-sub-21",
        "nameFa": "شرکت سروش مهستان عسلویه",
        "nameEn": "Soroush Mahestan Assaluyeh Co.",
        "industry": "پتروشیمی و انرژی",
        "logoUrl": "/customers/logos/ahdaf_sub_21.webp",
        "isCustomerOfEsp": true,
        "customerDirectoryId": "crm_2837"
      },
      {
        "id": "ahdaf-sub-20",
        "nameFa": "شرکت توسعه خدمات شایستگان آینده",
        "nameEn": "Shayestegan Ayandeh Services Dev.",
        "industry": "خدمات تخصصی",
        "logoUrl": "/customers/logos/ahdaf_sub_20.webp",
        "isCustomerOfEsp": true,
        "customerDirectoryId": "sub_ahdaf-sub-20"
      },
      {
        "id": "ahdaf-sub-19",
        "nameFa": "شرکت تجارت بین الملل اهداف",
        "nameEn": "Ahdaf International Trading Co.",
        "industry": "بازرگانی بین‌الملل",
        "logoUrl": "/customers/logos/ahdaf_sub_19.webp",
        "isCustomerOfEsp": true,
        "customerDirectoryId": "sub_ahdaf-sub-19"
      },
      {
        "id": "ahdaf-sub-18",
        "nameFa": "شرکت توسعه صنعتی و معدنی کانی نوید پارس",
        "nameEn": "Kani Navid Pars Mining & Industrial Dev.",
        "industry": "صنعت و معدن",
        "logoUrl": "/customers/logos/ahdaf_sub_18.svg",
        "isCustomerOfEsp": true,
        "customerDirectoryId": "sub_ahdaf-sub-18",
        "website": "https://kanico.co"
      },
      {
        "id": "ahdaf-sub-14",
        "nameFa": "شرکت توسعه صنایع انرژی اهداف",
        "nameEn": "Ahdaf Energy Industries Dev.",
        "industry": "انرژی و نیروگاه",
        "logoUrl": "/customers/logos/ahdaf_sub_14.webp",
        "isCustomerOfEsp": true,
        "customerDirectoryId": "sub_ahdaf-sub-14",
        "website": "https://ahdafenergy.com"
      },
      {
        "id": "kangan-petro",
        "nameFa": "پتروپالایش کنگان",
        "nameEn": "Kangan Petrorefining Co.",
        "industry": "جداسازی اتان و الفین اتان کراکر (الفین ۱۴)",
        "logoUrl": "/customers/logos/ahdaf_sub_13.webp",
        "isCustomerOfEsp": true,
        "plantLocation": "کنگان، بوشهر",
        "products": [
          "اتان بازیافتی",
          "اتیلن پلیمری",
          "پروپان و بوتان"
        ],
        "plantId": "olefin-kangan",
        "customerDirectoryId": "36",
        "website": "https://www.kpr-co.com"
      },
      {
        "id": "ahdaf-sub-12",
        "nameFa": "مهندسی و ساخت تأسیسات دریایی ایران",
        "nameEn": "Iranian Offshore Engineering & Construction (IOEC)",
        "industry": "سکوهای دریایی و خطوط لوله",
        "logoUrl": "/customers/logos/ahdaf_sub_12.webp",
        "isCustomerOfEsp": true,
        "customerDirectoryId": "sub_ahdaf-sub-12",
        "website": "https://www.ioec.com"
      },
      {
        "id": "ahdaf-sub-11",
        "nameFa": "توربو کمپرسور نفت",
        "nameEn": "Oil Turbo Compressor Co. (OTC)",
        "industry": "توربین و کمپرسور صنعتی",
        "logoUrl": "/customers/logos/ahdaf_sub_11.webp",
        "isCustomerOfEsp": true,
        "customerDirectoryId": "377",
        "website": "otcc.ir/"
      },
      {
        "id": "ahdaf-sub-10",
        "nameFa": "پالایش نفت جی",
        "nameEn": "Jey Oil Refining Co.",
        "industry": "قیر و فرآورده‌های نفتی",
        "logoUrl": "/customers/logos/ahdaf_sub_10.webp",
        "isCustomerOfEsp": true,
        "customerDirectoryId": "172",
        "website": "https://www.jeyoil.com/"
      },
      {
        "id": "ahdaf-sub-9",
        "nameFa": "پتروشیمی نخل آسماری",
        "nameEn": "Nakhl Asmari Petrochemical Co.",
        "industry": "پتروشیمی",
        "logoUrl": "/customers/logos/ahdaf_sub_9.webp",
        "isCustomerOfEsp": true,
        "customerDirectoryId": "72",
        "website": "www.napc.ir"
      },
      {
        "id": "ahdaf-sub-8",
        "nameFa": "گروه توسعه مالی مهرآیندگان",
        "nameEn": "Mehr Ayandegan Financial Group",
        "industry": "سرمایه‌گذاری و مالی",
        "logoUrl": "/customers/logos/ahdaf_sub_8.webp",
        "isCustomerOfEsp": true,
        "customerDirectoryId": "sub_ahdaf-sub-8",
        "website": "https://mehanfdg.ir"
      },
      {
        "id": "ahdaf-sub-7",
        "nameFa": "فراسکو عسلویه",
        "nameEn": "Farasco Assaluyeh Co.",
        "industry": "لجستیک و خدمات بندری",
        "logoUrl": "/customers/logos/ahdaf_sub_7.webp",
        "isCustomerOfEsp": true,
        "customerDirectoryId": "sub_ahdaf-sub-7",
        "website": "https://apc.co.ir"
      },
      {
        "id": "oiec-corp",
        "nameFa": "مهندسی و ساختمان صنایع نفت",
        "nameEn": "Oil Industries Engineering & Construction (OIEC)",
        "industry": "پیمانکاری عمومی EPC مگاپروژه‌های نفت و گاز",
        "logoUrl": "/customers/logos/ahdaf_sub_6.webp",
        "isCustomerOfEsp": true,
        "plantLocation": "تهران و مناطق عملیاتی جنوب",
        "products": [
          "طراحی و احداث پالایشگاه‌های گاز",
          "توسعه میادین نفتی"
        ],
        "customerDirectoryId": "461",
        "website": "www.oiecgroup.com"
      },
      {
        "id": "ahdaf-sub-5",
        "nameFa": "سرمایه گذاری صنعت نفت",
        "nameEn": "Oil Industry Investment Co. (OIIC)",
        "industry": "سرمایه‌گذاری انرژی",
        "logoUrl": "/customers/logos/ahdaf_sub_5.webp",
        "isCustomerOfEsp": true,
        "customerDirectoryId": "438",
        "website": "https://www.ripi.ir/"
      },
      {
        "id": "sepahan-oil",
        "nameFa": "نفت سپاهان",
        "nameEn": "Sepahan Oil Co.",
        "industry": "روانکارها و روغن موتور",
        "logoUrl": "/customers/logos/ahdaf_sub_2.webp",
        "isCustomerOfEsp": true,
        "plantLocation": "اصفهان، مجاورت پالایشگاه اصفهان",
        "products": [
          "روغن پایه SN",
          "روغن موتور اسپیدی",
          "اکستراکت",
          "پارافین و واکس"
        ],
        "customerDirectoryId": "749",
        "website": "https://sepahanoil.com/"
      },
      {
        "id": "ahdaf-sub-1",
        "nameFa": "صنایع تجهیزات نفت",
        "nameEn": "Oil Equipment Industries Co.",
        "industry": "تجهیزات نفت و گاز",
        "logoUrl": "/customers/logos/ahdaf_sub_1.webp",
        "isCustomerOfEsp": true,
        "customerDirectoryId": "1158",
        "website": "https://www.peic.co"
      }
    ],
    "tags": [
      "اهداف",
      "صندوق نفت",
      "سپاهان",
      "اویک",
      "کنگان",
      "سرمایه‌گذاری"
    ],
    "postalCode": "1991815161",
    "nationalIdNumber": "10103808813",
    "registrationNumber": "263475"
  },
  {
    "id": "shasta",
    "excelId": 960,
    "nameFa": "شرکت سرمایه‌گذاری تامین اجتماعی (شستا)",
    "nameEn": "Social Security Investment Co. (SSIC)",
    "companyAbbrv": "SSIC",
    "tseSymbol": "شستا",
    "codalUrl": "https://codal.ir/CompanyReports.aspx?symbol=شستا",
    "tsetmcUrl": "http://tsetmc.com/Loader.aspx?ParTree=151311&i=45678912345678901",
    "logoUrl": "/customers/logos/960.webp",
    "establishedYear": 1365,
    "headquartersFa": "تهران، خیابان ولیعصر، بالاتر از میدان ونک، پلاک ۲۴۸۴",
    "officeAddressFa": "تهران، خیابان ولیعصر، بالاتر از میدان ونک، پلاک ۲۴۸۴",
    "officePhone": "+98-21-88880000",
    "website": "https://shasta.ir",
    "descriptionFa": "شرکت سرمایه‌گذاری تامین اجتماعی (شستا) بزرگ‌ترین هلدینگ چندرشته‌ای سرمایه‌گذاری در ایران است که هلدینگ‌های تخصصی تاپیکو (نفت و گاز)، تیپیکو (دارویی)، تاسیکو (صدر تامین - معدن)، سیتا (سیمان) و صبا تامین را تحت مدیریت دارد.",
    "descriptionEn": "Social Security Investment Company (SHASTA) is the largest multi-sector investment conglomerate in Iran, overseeing specialized holdings across energy (TAPPICO), mining, pharma, and cement.",
    "subsidiaries": [
      {
        "id": "tappico-ssic",
        "nameFa": "سرمایه‌گذاری نفت و گاز و پتروشیمی تامین (تاپیکو)",
        "nameEn": "TAPPICO Holding",
        "companyAbbrv": "TAPPICO",
        "tseSymbol": "تاپیکو",
        "industry": "نفت، گاز، پتروشیمی و پالایشگاه",
        "role": "هلدینگ ارشد انرژی شستا",
        "plantLocation": "سراسر کشور",
        "isCustomerOfEsp": true,
        "customerDirectoryId": "sub_tappico-ssic",
        "website": "https://www.tappico.com",
        "logoUrl": "/customers/logos/207.webp"
      },
      {
        "id": "tipico-ssic",
        "nameFa": "سرمایه‌گذاری دارویی تامین (تیپیکو)",
        "nameEn": "TPICO Pharma Holding",
        "companyAbbrv": "TPICO",
        "tseSymbol": "تیپیکو",
        "industry": "داروسازی و مواد اولیه دارویی",
        "role": "بزرگترین هلدینگ دارویی کشور",
        "plantLocation": "تهران، البرز، تبریز و اصفهان",
        "customerDirectoryId": "sub_tipico-ssic",
        "website": "https://www.tpicoholding.com",
        "logoUrl": "/customers/logos/sub_tipico-ssic.webp"
      },
      {
        "id": "tasico-ssic",
        "nameFa": "سرمایه‌گذاری صدر تامین (تاصیکو)",
        "nameEn": "Sadr Tamin Mining Holding",
        "companyAbbrv": "TASICO",
        "tseSymbol": "تاصیکو",
        "industry": "معادن، طلا، فولاد و فلزات اساسی",
        "role": "هلدینگ معدنی شستا",
        "plantLocation": "معادن و صنایع معدنی کشور",
        "customerDirectoryId": "sub_tasico-ssic",
        "website": "https://tavanavar.com/fa",
        "logoUrl": "/customers/logos/sub_tasico-ssic.webp"
      },
      {
        "id": "sita-ssic",
        "nameFa": "سرمایه‌گذاری سیمان تامین (سیتا)",
        "nameEn": "Cement Tamin Holding",
        "companyAbbrv": "SITA",
        "tseSymbol": "سیتا",
        "industry": "سیمان، کلینکر و مصالح ساختمانی",
        "role": "بزرگترین تولیدکننده سیمان کشور",
        "plantLocation": "کارخانجات سیمان سراسر ایران",
        "customerDirectoryId": "sub_sita-ssic",
        "website": "https://sitaco.ir"
      },
      {
        "id": "saba-tamin-ssic",
        "nameFa": "سرمایه‌گذاری صبا تامین",
        "nameEn": "Saba Tamin Investment",
        "companyAbbrv": "SABA TAMIN",
        "tseSymbol": "صبا",
        "industry": "بانکداری، بیمه، تامین سرمایه و کارگزاری",
        "role": "بازوی مالی و خدمات بازار سرمایه شستا",
        "plantLocation": "تهران",
        "customerDirectoryId": "sub_saba-tamin-ssic",
        "website": "https://sabatamin.ir"
      }
    ],
    "tags": [
      "شستا",
      "تامین اجتماعی",
      "تاپیکو",
      "چندرشته‌ای",
      "بورس"
    ]
  },
  {
    "id": "shiran",
    "excelId": 959,
    "nameFa": "شرکت سرمایه‌گذاری صنایع شیمیایی ایران (شیران)",
    "nameEn": "Iran Chemical Industries Investment Co.",
    "companyAbbrv": "MSC / ICIIC",
    "tseSymbol": "شِران",
    "codalUrl": "https://codal.ir/CompanyReports.aspx?symbol=شیران",
    "tsetmcUrl": "http://tsetmc.com/Loader.aspx?ParTree=151311&i=56891234567890123",
    "logoUrl": "/customers/logos/959.webp",
    "establishedYear": 1363,
    "headquartersFa": "تهران، میدان آرژانتین، خیابان شهید احمد قصیر (بخارست)، خیابان دوازدهم، پلاک ۱۲",
    "officeAddressFa": "تهران، میدان آرژانتین، خیابان شهید احمد قصیر (بخارست)، خیابان دوازدهم، پلاک ۱۲",
    "officePhone": "+98-21-88730055",
    "website": "https://iciiclab.com",
    "descriptionFa": "شرکت سرمایه‌گذاری صنایع شیمیایی ایران (شیران) بزرگ‌ترین تولیدکننده آلکیل بنزن خطی (LAB) و نرمال پارافین در منطقه است که مواد اولیه صنایع بهداشتی و شوینده کشور را تامین می‌کند.",
    "descriptionEn": "Iran Chemical Industries Investment Co. (ICIIC / Shiran) is the principal producer of Linear Alkyl Benzene (LAB) and normal paraffin, providing vital feedstock for detergents and consumer chemicals.",
    "subsidiaries": [
      {
        "id": "shiran-isfahan-plant",
        "nameFa": "مجتمع شیمیایی اصفهان (واحد LAB)",
        "nameEn": "ICIIC Isfahan LAB Chemical Complex",
        "companyAbbrv": "Shiran Plant",
        "industry": "آلکیلاسیون و تفکیک پارافین",
        "role": "مرکز تولید آلکیل بنزن خطی و نرمال پارافین",
        "plantLocation": "اصفهان، کیلومتر ۱۰ جاده علویجه",
        "products": [
          "آلکیل بنزن خطی (LAB)",
          "نرمال پارافین",
          "آلکیلات سنگین (HAB)"
        ],
        "isCustomerOfEsp": true,
        "customerDirectoryId": "170",
        "logoUrl": "/customers/logos/170.webp",
        "website": "www.ecicig.ir/"
      },
      {
        "id": "shiran-bushehr-terminal",
        "nameFa": "پایانه و مخازن صادراتی بوشهر شیران",
        "nameEn": "Shiran Bushehr Maritime Export Terminal",
        "companyAbbrv": "Shiran Terminal",
        "industry": "انبارش مواد شیمیایی و پایانه صادرات دریایی",
        "role": "هاب صادرات فله LAB و محصولات به بازارهای هدف",
        "plantLocation": "بندر بوشهر، منطقه ویژه اقتصادی بندری",
        "products": [
          "صادرات دریایی LAB و مشتقات هیدروکربوری"
        ],
        "isCustomerOfEsp": true,
        "customerDirectoryId": "sub_shiran-bushehr-terminal"
      }
    ],
    "tags": [
      "شیران",
      "صنایع شیمیایی",
      "LAB",
      "نرمال پارافین",
      "بورس"
    ]
  },
  {
    "id": "sepehr-energy",
    "excelId": 987,
    "nameFa": "شرکت هلدینگ انرژی سپهر",
    "nameEn": "Sepehr Energy Co.",
    "companyAbbrv": "SEC",
    "logoUrl": "/customers/logos/987.webp",
    "establishedYear": 1389,
    "headquartersFa": "سعادت آباد،خیابان دوم شهید عبقری،خیابان دوم شمالی،پلاک ۱۵",
    "officeAddressFa": "سعادت آباد،خیابان دوم شهید عبقری،خیابان دوم شمالی،پلاک ۱۵",
    "officePhone": "+98-21-72871000 / +98-21-22082902",
    "postalCode": "1998665847",
    "nationalIdNumber": "10320227890",
    "registrationNumber": "373450",
    "economicCode": "411369456593",
    "website": "https://www.sepehrenergy.com",
    "descriptionFa": "شرکت هلدینگ انرژی سپهر وابسته به گروه مالی سپهر صادرات (بانک صادرات ایران) مجری مگاپروژه‌های متانول و پتروشیمی از جمله پتروشیمی سبلان، دنا و سیراف انرژی در عسلویه است.",
    "descriptionEn": "Sepehr Energy Holding, backed by Bank Saderat's Sepehr Financial Group, executes mega-scale petrochemical and methanol developments including Sabalan, Dena, and Siraf Energy complexes in Assaluyeh.",
    "subsidiaries": [
      {
        "id": "sabalan-petro",
        "nameFa": "پتروشیمی سبلان",
        "nameEn": "Sabalan Petrochemical Co.",
        "companyAbbrv": "Sabalan",
        "industry": "متانول گرید پتروشیمی",
        "role": "مگاپروژه متانول فاز ۲ عسلویه",
        "plantLocation": "منطقه ویژه اقتصادی انرژی پارس - عسلویه فاز ۲",
        "products": [
          "متانول گرید AA (۱.۶۵ میلیون تن)"
        ],
        "isCustomerOfEsp": true,
        "plantId": "methanol-sabalan",
        "customerDirectoryId": "69",
        "logoUrl": "/customers/logos/69_hq.webp",
        "website": "www.sabalanpico.com"
      },
      {
        "id": "dena-petro",
        "nameFa": "پتروشیمی دنا",
        "nameEn": "Dena Petrochemical Co.",
        "companyAbbrv": "Dena",
        "industry": "متانول گرید AA (فاز ۱ و ۲)",
        "role": "طرح متانول عسلویه فاز ۲",
        "plantLocation": "منطقه ویژه اقتصادی انرژی پارس - عسلویه فاز ۲",
        "products": [
          "متانول گرید AA"
        ],
        "isCustomerOfEsp": true,
        "customerDirectoryId": "20",
        "logoUrl": "/customers/logos/20.webp",
        "website": "http://denapico.com/"
      },
      {
        "id": "siraf-energy",
        "nameFa": "پتروشیمی سیراف انرژی",
        "nameEn": "Siraf Energy Petrochemical Co.",
        "companyAbbrv": "Siraf",
        "industry": "متانول و اسکله اختصاصی صادرات",
        "role": "طرح مگا متانول منطقه دیر",
        "plantLocation": "بندر دیر، بوشهر",
        "products": [
          "متانول گرید صادراتی"
        ],
        "isCustomerOfEsp": true,
        "customerDirectoryId": "76",
        "logoUrl": "/customers/logos/76.webp",
        "website": "http://sirafco.com/"
      },
      {
        "id": "lavan-petro",
        "nameFa": "پتروشیمی لاوان",
        "nameEn": "Lavan Chemical & Petrochemical Co.",
        "companyAbbrv": "Lavan",
        "industry": "اوره و آمونیاک جزیره لاوان",
        "role": "طرح تولید کود شیمیایی جزیره لاوان",
        "plantLocation": "جزیره لاوان، خلیج فارس",
        "products": [
          "اوره و آمونیاک"
        ],
        "isCustomerOfEsp": true,
        "customerDirectoryId": "sub_lavan-petro"
      }
    ],
    "tags": [
      "انرژی سپهر",
      "بانک صادرات",
      "متانول",
      "سبلان",
      "دنا",
      "سیراف"
    ]
  },
  {
    "id": "gubretas",
    "excelId": 212,
    "nameFa": "شرکت گوبره فابریکالاری ترک (گوبرتاش)",
    "nameEn": "GÜBRETAŞ (Gübre Fabrikaları T.A.Ş.)",
    "companyAbbrv": "GUBRETAS",
    "tseSymbol": "GUBRF",
    "logoUrl": "/customers/logos/212.webp",
    "headquartersFa": "استانبول، ترکیه / مجتمع پتروشیمی رازی ماهشهر",
    "website": "https://www.gubretas.com.tr",
    "descriptionFa": "شرکت گوبرتاش ترکیه بزرگ‌ترین تولیدکننده کود شیمیایی در ترکیه و مالک سهام مدیریتی پتروشیمی رازی ماهشهر است.",
    "descriptionEn": "GÜBRETAŞ is Turkey's leading chemical fertilizer corporation and the primary shareholder of Razi Petrochemical Complex in Mahshahr.",
    "subsidiaries": [
      {
        "id": "razi-petro",
        "nameFa": "پتروشیمی رازی",
        "nameEn": "Razi Petrochemical Co.",
        "companyAbbrv": "RPC",
        "tseSymbol": "رازی",
        "industry": "کودهای شیمیایی، آمونیاک، اوره و اسید فسفریک",
        "role": "بزرگترین مجتمع تولید کودهای ازته و فسفاته خاورمیانه",
        "plantLocation": "منطقه ویژه اقتصادی پتروشیمی ماهشهر",
        "products": [
          "آمونیاک",
          "اوره گرانول",
          "اسید فسفریک",
          "اسید سولفوریک",
          "کود دی‌آمونیوم فسفات (DAP)",
          "گوگرد گرانول"
        ],
        "isCustomerOfEsp": true,
        "plantId": "fertilizer-razi",
        "customerDirectoryId": "67",
        "logoUrl": "/customers/logos/67.webp",
        "website": "http://www.razip.com/"
      },
      {
        "id": "gubretas-logistics",
        "nameFa": "پایانه دریایی و لجستیک صادراتی رازی",
        "nameEn": "Razi Maritime Terminal & Logistics",
        "companyAbbrv": "Razi Terminal",
        "industry": "حمل و نقل دریایی محصولات شیمیایی و گاز آمونیاک",
        "role": "اسکله اختصاصی و ناوگان حمل آمونیاک به ترکیه",
        "plantLocation": "بندر امام خمینی، ماهشهر",
        "products": [
          "انبارش گوگرد",
          "بارگیری کشتی‌های مخزن‌دار آمونیاک"
        ],
        "isCustomerOfEsp": true,
        "customerDirectoryId": "sub_gubretas-logistics"
      }
    ],
    "tags": [
      "گوبرتاش",
      "ترکیه",
      "رازی",
      "کود شیمیایی",
      "آمونیاک"
    ]
  },
  {
    "id": "petro-techna",
    "excelId": 787,
    "nameFa": "شرکت پترو تکنا",
    "nameEn": "Petro Techna Co.",
    "companyAbbrv": "PTC",
    "logoUrl": "/customers/logos/787.svg",
    "website": "https://petro-techna.com",
    "postalCode": "1937743911",
    "nationalIdNumber": "10861205693",
    "registrationNumber": "2814",
    "descriptionFa": "شرکت پترو تکنا در زمینه مهندسی، مشاوره، تدارکات و احداث تجهیزات فرآیندی سطح‌الارضی نفت و گاز و تفکیک‌کننده‌ها فعالیت می‌نماید.",
    "descriptionEn": "Petro Techna provides specialized engineering, procurement, and process package solutions for surface oil, gas, and separation systems.",
    "subsidiaries": [
      {
        "id": "petro-techna-eng",
        "nameFa": "مهندسی فرآیند پترو تکنا",
        "nameEn": "Petro Techna Process Engineering",
        "companyAbbrv": "PTC Eng",
        "industry": "مهندسی بسته‌های فرآیندی و مخازن نفت و گاز",
        "role": "طراحی و ساخت پکیج‌های فرآیندی اسکیدماونت",
        "plantLocation": "تهران و کارگاه‌های ساخت تجهیزات فرآیندی",
        "products": [
          "تفکیک‌کننده‌های دوفازی و سه‌فازی نفت و گاز",
          "سیستم‌های فیلتراسیون",
          "اسکیدهای تزریق مواد شیمیایی"
        ],
        "isCustomerOfEsp": true,
        "customerDirectoryId": "787",
        "logoUrl": "/customers/logos/787.svg",
        "website": "https://petro-techna.com"
      }
    ],
    "tags": [
      "پترو تکنا",
      "مهندسی نفت",
      "تجهیزات فرآیندی"
    ]
  },
  {
    "id": "entekhab-oil-gas",
    "nameFa": "هلدینگ نفت، گاز و پتروشیمی انتخاب",
    "nameEn": "Entekhab Oil, Gas & Petrochemical Holding",
    "companyAbbrv": "ENOGP",
    "logoUrl": "/customers/logos/1053.webp",
    "establishedYear": 1384,
    "headquartersFa": "تهران، خیابان مطهری، تقاطع سهروردی شمالی، پلاک ۱۰۰",
    "officeAddressFa": "تهران، خیابان مطهری، تقاطع سهروردی شمالی، پلاک ۱۰۰",
    "officePhone": "+98-21-91080007",
    "website": "https://enogp.ir",
    "descriptionFa": "هلدینگ نفت، گاز و پتروشیمی انتخاب (زیرمجموعه گروه صنعتی انتخاب) زنجیره تولید و بازرگانی پلیمرهای استایرنی (EPS، GPPS و HIPS) و طرح‌های پتروشیمی را در عسلویه و اصفهان مدیریت می‌کند.",
    "descriptionEn": "Entekhab Oil, Gas & Petrochemical Holding manages styrenic polymer (EPS, GPPS, HIPS) production, trading, and downstream petrochemical developments in Assaluyeh and Isfahan.",
    "subsidiaries": [
      {
        "id": "entekhab-polystyrene",
        "nameFa": "شرکت توسعه صنایع پتروشیمی پلی‌استایرن انتخاب",
        "nameEn": "Entekhab Polystyrene Petrochemical Industries Dev. Co.",
        "industry": "الفین، پلیمرهای استایرنی و لاستیک",
        "plantLocation": "منطقه ویژه اقتصادی انرژی پارس - عسلویه",
        "isCustomerOfEsp": true,
        "customerDirectoryId": "1053",
        "logoUrl": "/customers/logos/1053.webp",
        "website": "https://enogp.ir"
      },
      {
        "id": "paydar-entekhab-trading",
        "nameFa": "بازرگانی نفت، گاز و پتروشیمی پایدار انتخاب",
        "nameEn": "Paydar Entekhab Oil, Gas & Petrochemical Trading Co.",
        "industry": "بازرگانی بین‌الملل",
        "role": "بازوی بازرگانی و صادرات محصولات پتروشیمی هلدینگ انتخاب",
        "customerDirectoryId": "SUB-entekhab-paydar",
        "logoUrl": "/customers/logos/1053.webp",
        "website": "https://enogp.ir",
        "isCustomerOfEsp": true
      },
      {
        "id": "kimia-petro-entekhab",
        "nameFa": "شرکت کیمیا صنایع پترو انتخاب اصفهان",
        "nameEn": "Kimia Petro Entekhab Isfahan Co.",
        "industry": "توسعه صنایع پایین‌دستی پتروشیمی",
        "plantLocation": "اصفهان",
        "customerDirectoryId": "SUB-entekhab-kimia",
        "logoUrl": "/customers/logos/1053.webp",
        "website": "https://enogp.ir",
        "isCustomerOfEsp": true
      },
      {
        "id": "entekhab-sepehr-asia",
        "nameFa": "شرکت شیمیایی انتخاب سپهر آسیا",
        "nameEn": "Entekhab Sepehr Asia Chemical Co.",
        "industry": "توسعه صنایع پایین‌دستی پتروشیمی",
        "customerDirectoryId": "SUB-entekhab-sepehr",
        "logoUrl": "/customers/logos/1053.webp",
        "website": "https://enogp.ir",
        "isCustomerOfEsp": true
      },
      {
        "id": "entekhab-kangan-pp",
        "nameFa": "پروپیلن و پلی‌پروپیلن انتخاب کنگان",
        "nameEn": "Entekhab Kangan Propylene & Polypropylene Co.",
        "industry": "پلی‌پروپیلن و هموپلیمر/کوپلیمر",
        "plantLocation": "کنگان، بوشهر",
        "customerDirectoryId": "SUB-entekhab-kangan",
        "logoUrl": "/customers/logos/1053.webp",
        "website": "https://enogp.ir",
        "isCustomerOfEsp": true
      }
    ],
    "tags": [
      "انتخاب",
      "پلی‌استایرن",
      "پتروشیمی",
      "عسلویه"
    ]
  },
  {
    "id": "sadid",
    "excelId": 1080,
    "nameFa": "گروه صنعتی سدید",
    "nameEn": "Sadid Industrial Group",
    "companyAbbrv": "SADID",
    "tseSymbol": "وسدید",
    "codalUrl": "https://codal.ir/CompanyReports.aspx?symbol=وسدید",
    "logoUrl": "/customers/logos/1080.webp",
    "establishedYear": 1342,
    "headquartersFa": "تهران، بلوار میرداماد، بین خیابان شمس تبریزی شمالی و پمپ بنزین، پلاک ۱۸۵",
    "officeAddressFa": "تهران، بلوار میرداماد، بین خیابان شمس تبریزی شمالی و پمپ بنزین، پلاک ۱۸۵",
    "officePhone": "+98-21-22269993-6",
    "postalCode": "1919913888",
    "website": "https://www.sadid.ir",
    "descriptionFa": "گروه صنعتی سدید (با نماد بورسی وسدید) از باسابقه‌ترین هلدینگ‌های صنعتی و انرژی کشور در زمینه تولید لوله‌های انتقال نفت و گاز، سازه‌های دریایی، توربین و پمپ‌های بزرگ، نیروگاه‌های تجدیدپذیر و تجهیزات سنگین است.",
    "descriptionEn": "Sadid Industrial Group (TSE: وسدید) is one of Iran's longest-standing industrial and energy conglomerates active in line pipe manufacturing, offshore structures, large pumps and turbines, and renewable power projects.",
    "subsidiaries": [
      {
        "id": "tasdid",
        "nameFa": "شرکت توسعه سازه‌های دریایی تسدید",
        "nameEn": "Tasdid Offshore Structures Dev. Co.",
        "companyAbbrv": "TASDID",
        "industry": "سکوهای دریایی و خطوط لوله",
        "isCustomerOfEsp": true,
        "customerDirectoryId": "1015",
        "logoUrl": "/customers/logos/auto2_1015.png",
        "website": "https://www.tasdid.com"
      },
      {
        "id": "sadid-tiv-energy",
        "nameFa": "شرکت سدید جهان صنعت (تیو انرژی)",
        "nameEn": "Sadid Jahan Sanat (TIV Energy)",
        "industry": "انرژی و نیروگاه",
        "isCustomerOfEsp": true,
        "customerDirectoryId": "808",
        "logoUrl": "/customers/logos/808.webp",
        "website": "https://tivenergy.com/"
      },
      {
        "id": "sadid-namad-sanat",
        "nameFa": "شرکت نماد صنعت سدید",
        "nameEn": "Namad Sanat Sadid Co.",
        "industry": "ساخت تجهیزات صنعتی و لوله‌سازی",
        "isCustomerOfEsp": true,
        "customerDirectoryId": "711",
        "logoUrl": "/customers/logos/711.webp",
        "website": "http://sadidis.ir/"
      },
      {
        "id": "sadid-omran-mohaseb",
        "nameFa": "شرکت عمران محاسب سدید",
        "nameEn": "Omran Mohaseb Sadid Co.",
        "industry": "مهندسی و اجرای پروژه‌های صنعتی و عمرانی",
        "isCustomerOfEsp": true,
        "customerDirectoryId": "717",
        "logoUrl": "/customers/logos/717.webp",
        "website": "https://www.omransadid.com"
      },
      {
        "id": "sadid-pipe-eq",
        "nameFa": "شرکت لوله و تجهیزات سدید",
        "nameEn": "Sadid Pipe & Equipment Co.",
        "tseSymbol": "فسدید",
        "industry": "ساخت تجهیزات صنعتی و لوله‌سازی",
        "role": "تولیدکننده لوله‌های فولادی اسپیرال و درزجوش",
        "customerDirectoryId": "SUB-sadid-pipe",
        "logoUrl": "/customers/logos/sub_sadid-pipe.png",
        "website": "https://sadidpipe.com",
        "isCustomerOfEsp": true
      },
      {
        "id": "sadid-mahshahr-pipe",
        "nameFa": "شرکت لوله‌سازی ماهشهر",
        "nameEn": "Mahshahr Pipe Mill Co.",
        "industry": "ساخت تجهیزات صنعتی و لوله‌سازی",
        "plantLocation": "ماهشهر، خوزستان",
        "customerDirectoryId": "SUB-sadid-mahshahr",
        "logoUrl": "/customers/logos/sub_sadid-mahshahr.png",
        "website": "https://mpm.ir",
        "isCustomerOfEsp": true
      },
      {
        "id": "sadid-petco",
        "nameFa": "شرکت تولید پمپ‌های بزرگ و توربین آبی (پتکو)",
        "nameEn": "Pump & Hydro Turbine Co. (PETCO)",
        "companyAbbrv": "PETCO",
        "industry": "توربین و کمپرسور صنعتی",
        "customerDirectoryId": "SUB-sadid-petco",
        "logoUrl": "/customers/logos/sub_sadid-petco.png",
        "website": "https://pumpturbine.co",
        "isCustomerOfEsp": true
      },
      {
        "id": "sadid-saba-niroo",
        "nameFa": "شرکت صبا نیرو",
        "nameEn": "Saba Niroo Co.",
        "industry": "انرژی‌های تجدیدپذیر و نیروگاه",
        "role": "ساخت توربین‌های بادی و توسعه نیروگاه‌های تجدیدپذیر",
        "customerDirectoryId": "SUB-sadid-sabaniroo",
        "logoUrl": "/customers/logos/1080.webp",
        "website": "https://sabaniroo.com",
        "isCustomerOfEsp": true
      }
    ],
    "tags": [
      "سدید",
      "وسدید",
      "لوله‌سازی",
      "تسدید",
      "انرژی"
    ]
  },
  {
    "id": "packman",
    "excelId": 378,
    "nameFa": "گروه صنعتی پاکمن",
    "nameEn": "Packman Industrial Group",
    "companyAbbrv": "PACKMAN",
    "logoUrl": "/customers/logos/378.webp",
    "establishedYear": 1354,
    "headquartersFa": "تهران، میدان آرژانتین، خیابان بیهقی، بین کوچه هشتم و دهم شرقی، پلاک ۱۴",
    "officeAddressFa": "تهران، میدان آرژانتین، خیابان بیهقی، بین کوچه هشتم و دهم شرقی، پلاک ۱۴",
    "officePhone": "+98-21-42362",
    "website": "https://www.packmangroup.com",
    "descriptionFa": "گروه صنعتی پاکمن از پیشگامان طراحی و تولید بویلرهای بخار، آبگرم و روغن داغ، مشعل‌های صنعتی، سیستم‌های سرمایش و تهویه مطبوع و تجهیزات تصفیه آب در ایران است.",
    "descriptionEn": "Packman Industrial Group is a leading Iranian manufacturer of steam, hot water, and thermal oil boilers, industrial burners, HVAC chillers, and water treatment systems.",
    "subsidiaries": [
      {
        "id": "packman-boilers",
        "nameFa": "پاکمن (تجهیزات گرمایشی و بویلر)",
        "nameEn": "Packman Boilers & Heating Systems",
        "industry": "بویلرهای بازیاب حرارتی HRSG و صنعتی",
        "plantLocation": "تهران (پرند) و اصفهان",
        "isCustomerOfEsp": true,
        "customerDirectoryId": "378",
        "logoUrl": "/customers/logos/378.webp",
        "website": "https://www.packmangroup.com"
      },
      {
        "id": "raadman-burners",
        "nameFa": "رادمن (مشعل‌های صنعتی و نیروگاهی)",
        "nameEn": "Raadman Industrial Burners",
        "industry": "سیستم‌های احتراق و مشعل صنعتی",
        "role": "طراحی و ساخت مشعل‌های صنعتی، نیروگاهی و پتروشیمی",
        "customerDirectoryId": "SUB-packman-raadman",
        "logoUrl": "/customers/logos/sub_packman.png",
        "website": "https://packman-group.com",
        "isCustomerOfEsp": true
      },
      {
        "id": "chillman-hvac",
        "nameFa": "چیلمن (سرمایش و تهویه مطبوع)",
        "nameEn": "Chillman Cooling & HVAC",
        "industry": "سرمایش، چیلر و تهویه صنعتی",
        "customerDirectoryId": "SUB-packman-chillman",
        "logoUrl": "/customers/logos/sub_packman.png",
        "website": "https://packman-group.com",
        "isCustomerOfEsp": true
      },
      {
        "id": "roman-water",
        "nameFa": "رومن (آب شیرین‌کن و تصفیه آب)",
        "nameEn": "Roman Water Treatment Systems",
        "industry": "تصفیه آب و فاضلاب صنعتی",
        "customerDirectoryId": "SUB-packman-roman",
        "logoUrl": "/customers/logos/sub_packman.png",
        "website": "https://packman-group.com",
        "isCustomerOfEsp": true
      },
      {
        "id": "greenman-greenhouse",
        "nameFa": "گرین‌من (تجهیزات گلخانه‌ای صنعتی)",
        "nameEn": "Greenman Greenhouse Systems",
        "industry": "تجهیزات گلخانه‌ای صنعتی",
        "customerDirectoryId": "SUB-packman-greenman",
        "logoUrl": "/customers/logos/sub_packman.png",
        "website": "https://packman-group.com",
        "isCustomerOfEsp": true
      }
    ],
    "tags": [
      "پاکمن",
      "بویلر",
      "رادمن",
      "مشعل",
      "تصفیه آب"
    ]
  },
  {
    "id": "hydro-pars",
    "excelId": 382,
    "nameFa": "گروه صنعتی هیدرو پارس",
    "nameEn": "Hydro Pars Industrial Group",
    "companyAbbrv": "HYDROPARS",
    "logoUrl": "/customers/logos/382.webp",
    "establishedYear": 1387,
    "headquartersFa": "تهران، خیابان کریمخان، خیابان ایرانشهر، خیابان آذرشهر، پلاک ۱۲",
    "officeAddressFa": "تهران، خیابان کریمخان، خیابان ایرانشهر، خیابان آذرشهر، پلاک ۱۲",
    "officePhone": "+98-21-42827",
    "website": "https://www.hydropars.com",
    "descriptionFa": "گروه صنعتی هیدرو پارس در زمینه طراحی و ساخت پکیج‌های تزریق مواد شیمیایی، پمپ‌های دوزینگ، سیستم‌های تصفیه آب و فاضلاب و فیلتراسیون سیالات صنایع نفت، گاز و پتروشیمی فعالیت دارد.",
    "descriptionEn": "Hydro Pars Industrial Group specializes in chemical injection packages, dosing pumps, industrial water and wastewater treatment systems, and fluid filtration solutions for oil, gas, and petrochemical plants.",
    "subsidiaries": [
      {
        "id": "hydro-pars-petro-sayal",
        "nameFa": "شرکت هیدرو پارس پترو سیال",
        "nameEn": "Hydro Pars Petro Sayal Co.",
        "industry": "تصفیه آب و فاضلاب صنعتی",
        "isCustomerOfEsp": true,
        "customerDirectoryId": "382",
        "logoUrl": "/customers/logos/382.webp",
        "website": "https://www.hydropars.com"
      },
      {
        "id": "hydro-pars-kimia",
        "nameFa": "شرکت هیدرو پارس کیمیا",
        "nameEn": "Hydro Pars Kimia Co.",
        "industry": "پکیج‌های تزریق مواد شیمیایی و فیلتراسیون",
        "customerDirectoryId": "SUB-hydropars-kimia",
        "logoUrl": "/customers/logos/382.webp",
        "website": "https://www.cheminject.com",
        "isCustomerOfEsp": true
      }
    ],
    "tags": [
      "هیدرو پارس",
      "تصفیه آب",
      "پمپ تزریق",
      "پتروشیمی"
    ]
  },
  {
    "id": "bonda-group",
    "excelId": 581,
    "nameFa": "گروه توسعه بن دا",
    "nameEn": "Bonda Development Group",
    "companyAbbrv": "BONDA",
    "logoUrl": "/customers/logos/581.webp",
    "establishedYear": 1387,
    "headquartersFa": "تهران، محله آرارات، بزرگراه هاشمی رفسنجانی (نیایش)، مجتمع شهرک فجر",
    "officeAddressFa": "تهران، محله آرارات، بزرگراه هاشمی رفسنجانی (نیایش)، مجتمع شهرک فجر",
    "website": "https://www.bondagroup.com",
    "descriptionFa": "گروه توسعه بن دا یک هلدینگ چندرشته‌ای فعال در حوزه‌های انرژی و نیروگاه (EPC نفت و گاز)، زیست‌فناوری صنعتی، ساختمان پایدار، بازرگانی ماشین‌آلات صنعتی و تشخیص پزشکی است.",
    "descriptionEn": "Bonda Development Group is a diversified Iranian holding active in energy and EPC oil & gas projects, industrial biotechnology, sustainable construction, industrial machinery trading, and medical diagnostics.",
    "subsidiaries": [
      {
        "id": "hirbodan-bonda",
        "nameFa": "شرکت هیربدان",
        "nameEn": "Hirbodan Co.",
        "industry": "پیمانکاری عمومی EPC مگاپروژه‌های نفت، گاز و پتروشیمی",
        "role": "بازوی انرژی، نیروگاه و EPC گروه بن‌دا",
        "customerDirectoryId": "448",
        "isCustomerOfEsp": true
      },
      {
        "id": "bonda-faravar",
        "nameFa": "توسعه بن‌دا فرآور (بایولوئنس)",
        "nameEn": "Bonda Faravar Dev. (Bioluence)",
        "industry": "زیست‌فناوری و تولید آنزیم‌های صنعتی",
        "plantLocation": "شهرک صنعتی صفادشت، تهران",
        "customerDirectoryId": "SUB-bonda-faravar",
        "logoUrl": "/customers/logos/sub_bonda.png",
        "website": "https://bondafaravar.com",
        "isCustomerOfEsp": true
      },
      {
        "id": "bonda-nirooye-shams",
        "nameFa": "شرکت نیروی شمس قشم",
        "nameEn": "Nirooye Shams Qeshm Co.",
        "industry": "توربین و کمپرسور صنعتی",
        "role": "مهندسی، بازرگانی و بازسازی ماشین‌آلات صنعتی نفت و گاز و نیروگاهی",
        "customerDirectoryId": "SUB-bonda-shams",
        "logoUrl": "/customers/logos/sub_bonda.png",
        "website": "https://bondagroup.com",
        "isCustomerOfEsp": true
      },
      {
        "id": "bonda-sakhteman",
        "nameFa": "شرکت بن‌دا ساختمان",
        "nameEn": "Bonda Construction Co.",
        "industry": "سرمایه‌گذاری و توسعه ساختمانی",
        "customerDirectoryId": "SUB-bonda-sakhteman",
        "logoUrl": "/customers/logos/sub_bonda.png",
        "website": "https://bondagroup.com",
        "isCustomerOfEsp": true
      },
      {
        "id": "bonda-sanjeh",
        "nameFa": "شرکت سنجه",
        "nameEn": "Sanjeh Co.",
        "industry": "فناوری پزشکی و کیت‌های تشخیصی",
        "customerDirectoryId": "SUB-bonda-sanjeh",
        "logoUrl": "/customers/logos/sub_bonda.png",
        "website": "https://bondagroup.com",
        "isCustomerOfEsp": true
      },
      {
        "id": "bonda-viracell",
        "nameFa": "شرکت ویراسلول",
        "nameEn": "Viracell Co.",
        "industry": "داروسازی و مواد اولیه دارویی",
        "customerDirectoryId": "SUB-bonda-viracell",
        "logoUrl": "/customers/logos/sub_bonda.png",
        "website": "https://viracellule.com",
        "isCustomerOfEsp": true
      }
    ],
    "tags": [
      "بن دا",
      "هیربدان",
      "انرژی",
      "زیست‌فناوری"
    ]
  },
  {
    "id": "atieh-pardazan-sharif",
    "excelId": 771,
    "nameFa": "هلدینگ آتیه پردازان شریف",
    "nameEn": "Atieh Pardazan Sharif Holding",
    "companyAbbrv": "APZ SHARIF",
    "logoUrl": "/customers/logos/771.webp",
    "establishedYear": 1390,
    "headquartersFa": "تهران، بزرگراه شهید همت، خیابان عدل شمالی، میدان غفاری، خیابان شهید مخبری، پلاک ۲۹",
    "officeAddressFa": "تهران، بزرگراه شهید همت، خیابان عدل شمالی، میدان غفاری، خیابان شهید مخبری، پلاک ۲۹",
    "officePhone": "+98-21-46132295",
    "website": "https://www.apzsharif.com",
    "descriptionFa": "هلدینگ آتیه پردازان ظهور شریف یک مجموعه دانش‌بنیان در حوزه فناوری‌های صنعتی نفت، گاز، پتروشیمی، آب و فولاد است که در تولید سامانه‌های الکتروکلریناسیون، آندهای MMO، راپچر دیسک و بازیابی پسماند فولادی فعالیت دارد.",
    "descriptionEn": "Atieh Pardazan Sharif is a knowledge-based industrial holding supplying electrochlorination units, MMO electrochemical anodes, rupture discs, and steel slag recovery solutions.",
    "subsidiaries": [
      {
        "id": "apclor",
        "nameFa": "اپ کلر (APCLOR)",
        "nameEn": "APCLOR Electrochlorination Systems",
        "companyAbbrv": "APCLOR",
        "industry": "تصفیه آب و فاضلاب صنعتی",
        "role": "تولیدکننده سامانه‌های گندزدایی آب و واحدهای الکتروکلریناسیون",
        "customerDirectoryId": "SUB-atieh-apclor",
        "logoUrl": "/customers/logos/771.webp",
        "website": "https://apclor.com",
        "isCustomerOfEsp": true
      },
      {
        "id": "danesh-pardazan-atieh-foulad",
        "nameFa": "شرکت دانش پردازان آتیه فولاد (XENODE)",
        "nameEn": "Danesh Pardazan Atieh Foulad (XENODE)",
        "companyAbbrv": "XENODE",
        "industry": "صنایع فولاد و بازیابی سرباره",
        "customerDirectoryId": "SUB-atieh-xenode",
        "logoUrl": "/customers/logos/771.webp",
        "website": "https://atiehfoulad.ir",
        "isCustomerOfEsp": true
      },
      {
        "id": "atieh-sazan-electrode-sharif",
        "nameFa": "شرکت آتیه سازان الکترود شریف",
        "nameEn": "Atieh Sazan Electrode Sharif Co.",
        "industry": "الکتروشیمی و تولید آندهای صنعتی",
        "customerDirectoryId": "SUB-atieh-electrode",
        "logoUrl": "/customers/logos/771.webp",
        "website": "https://apzsharif.com",
        "isCustomerOfEsp": true
      }
    ],
    "tags": [
      "آتیه پردازان شریف",
      "دانش‌بنیان",
      "الکتروکلریناسیون",
      "راپچر دیسک"
    ]
  },
  {
    "id": "tadbir-construction",
    "nameFa": "گروه توسعه ساختمان تدبیر",
    "nameEn": "Tadbir Construction Development Group",
    "companyAbbrv": "TCD",
    "logoUrl": "/customers/logos/crm_2803.webp",
    "establishedYear": 1387,
    "headquartersFa": "تهران، محله آرژانتین-ساعی، خیابان زاگرس، خیابان سی و سوم، پلاک ۱۴، طبقه اول",
    "officeAddressFa": "تهران، محله آرژانتین-ساعی، خیابان زاگرس، خیابان سی و سوم، پلاک ۱۴، طبقه اول",
    "postalCode": "1516664111",
    "website": "http://tcdgroup.ir/",
    "descriptionFa": "گروه توسعه ساختمان تدبیر (وابسته به گروه توسعه اقتصادی تدبیر) هلدینگ تخصصی سرمایه‌گذاری و اجرای پروژه‌های بزرگ ساختمانی و عمرانی کشور است.",
    "descriptionEn": "Tadbir Construction Development Group is the specialized real estate and large-scale civil construction holding of Tadbir Economic Development Group.",
    "subsidiaries": [
      {
        "id": "omid-construction-dev",
        "nameFa": "شرکت توسعه و عمران امید",
        "nameEn": "Omid Construction Development Co.",
        "tseSymbol": "ثامید",
        "industry": "سرمایه‌گذاری و توسعه ساختمانی",
        "customerDirectoryId": "SUB-tadbir-omid",
        "logoUrl": "/customers/logos/sub_omid.png",
        "website": "https://omidcdco.ir",
        "isCustomerOfEsp": true
      },
      {
        "id": "behsaz-kashaneh-tehran",
        "nameFa": "شرکت بهساز کاشانه تهران",
        "nameEn": "Behsaz Kashaneh Tehran Co.",
        "tseSymbol": "ثبهساز",
        "industry": "سرمایه‌گذاری و توسعه ساختمانی",
        "customerDirectoryId": "SUB-tadbir-behsaz",
        "logoUrl": "/customers/logos/sub_behsaz.png",
        "website": "https://behsazco.ir",
        "isCustomerOfEsp": true
      },
      {
        "id": "roya-sakhteman-aria",
        "nameFa": "شرکت رویا ساختمان آریا",
        "nameEn": "Roya Sakhteman Aria Co.",
        "industry": "سرمایه‌گذاری و توسعه ساختمانی",
        "customerDirectoryId": "SUB-tadbir-roya",
        "logoUrl": "/customers/logos/sub_roya.webp",
        "website": "https://arc.co.ir",
        "isCustomerOfEsp": true
      },
      {
        "id": "toseeh-garan-omran-tadbir",
        "nameFa": "شرکت توسعه گران عمران ساختمان تدبیر",
        "nameEn": "Toseeh Garan Omran Sakhteman Tadbir Co.",
        "industry": "سرمایه‌گذاری و توسعه ساختمانی",
        "customerDirectoryId": "SUB-tadbir-toseehgaran",
        "logoUrl": "/customers/logos/crm_2803.webp",
        "website": "http://tcdgroup.ir/",
        "isCustomerOfEsp": true
      }
    ],
    "tags": [
      "تدبیر",
      "ساختمان",
      "عمرانی",
      "ثامید",
      "ثبهساز"
    ]
  },
  {
    "id": "vista-energy",
    "excelId": 1037,
    "nameFa": "گروه توسعه انرژی ویستا",
    "nameEn": "Vista Energy Development Group",
    "companyAbbrv": "VISTA",
    "logoUrl": "/customers/logos/auto2_1037.png",
    "establishedYear": 1381,
    "headquartersFa": "تهران، محله داوودیه، میدان نجم‌آباد، خیابان شمس تبریزی شمالی، پلاک ۱۴، طبقه ۴، واحد ۱۴",
    "officeAddressFa": "تهران، محله داوودیه، میدان نجم‌آباد، خیابان شمس تبریزی شمالی، پلاک ۱۴، طبقه ۴، واحد ۱۴",
    "officePhone": "+98-21-22723953",
    "website": "https://vista-energy.ir",
    "descriptionFa": "گروه توسعه انرژی ویستا در زمینه طراحی، تامین تجهیزات و احداث نیروگاه‌های تجدیدپذیر (به‌ویژه خورشیدی)، سامانه‌های برق هیبریدی و ذخیره‌سازی انرژی فعالیت می‌کند.",
    "descriptionEn": "Vista Energy Development Group specializes in renewable and solar power plants, hybrid power systems, energy storage, and related electrical equipment supply.",
    "subsidiaries": [
      {
        "id": "vista-energy-diana",
        "nameFa": "ویستا انرژی دیانا",
        "nameEn": "Vista Energy Diana",
        "industry": "انرژی‌های تجدیدپذیر و نیروگاه",
        "customerDirectoryId": "SUB-vista-energy",
        "logoUrl": "/customers/logos/sub_vista-energy.png",
        "website": "https://vista-energy.ir",
        "isCustomerOfEsp": true
      },
      {
        "id": "vista-tejarat-diana",
        "nameFa": "ویستا تجارت دیانا",
        "nameEn": "Vista Tejarat Diana",
        "industry": "بازرگانی بین‌الملل",
        "customerDirectoryId": "SUB-vista-tejarat",
        "logoUrl": "/customers/logos/sub_vista-energy.png",
        "website": "https://vista-energy.ir",
        "isCustomerOfEsp": true
      }
    ],
    "tags": [
      "ویستا",
      "انرژی خورشیدی",
      "تجدیدپذیر",
      "نیروگاه"
    ]
  }
];
