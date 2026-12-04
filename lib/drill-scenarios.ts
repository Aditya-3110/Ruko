import type {
  DrillScenario,
  LocalizedText,
  RedFlagId,
  ScenarioId,
} from "./drill-types";

export const RED_FLAG_INFO: Record<
  RedFlagId,
  { label: LocalizedText; explanation: LocalizedText }
> = {
  urgency: {
    label: {
      hi: "जल्दीबाज़ी और दबाव",
      en: "Rushing you right now",
      hinglish: "Jaldibaazi aur pressure",
    },
    explanation: {
      hi: "असली बैंक या सरकारी दफ्तर कभी अभी तुरंत फैसला करने का दबाव नहीं डालते।",
      en: "A real bank or office never forces you to decide in seconds.",
      hinglish:
        "Asli bank ya office kabhi abhi turant faisla karne ka pressure nahi dalta.",
    },
  },
  threat: {
    label: {
      hi: "डराना और धमकी देना",
      en: "Scary threats",
      hinglish: "Darana aur dhamki dena",
    },
    explanation: {
      hi: "खाता बंद होने या पुलिस केस की धमकी देकर डराना फ्रॉड की सबसे बड़ी पहचान है।",
      en: "Threatening to block your account or arrest you is a classic scam trick.",
      hinglish:
        "Account band karne ya police case ki dhamki dena scam ki sabse badi pehchan hai.",
    },
  },
  secret_code: {
    label: {
      hi: "फोन का गुप्त कोड माँगना",
      en: "Asking for your SMS code",
      hinglish: "Phone ka secret code maangna",
    },
    explanation: {
      hi: "बैंक या कोई भी असली कर्मचारी कभी फोन पर आया कोड नहीं माँगता।",
      en: "A real bank never asks for the secret code sent to your phone.",
      hinglish:
        "Asli bank kabhi phone par aaya secret code nahi maangta.",
    },
  },
  install_app: {
    label: {
      hi: "सपोर्ट ऐप डाउनलोड करवाना",
      en: "Asking to install a support app",
      hinglish: "Support app install karwana",
    },
    explanation: {
      hi: "अनजान ऐप से ठग आपके फोन की स्क्रीन देख सकते हैं और पैसे निकाल सकते हैं।",
      en: "A support app lets a stranger see your phone screen and steal money.",
      hinglish:
        "Anjaan app se thag aapke phone ki screen dekh sakte hain aur paise nikaal sakte hain.",
    },
  },
  secrecy: {
    label: {
      hi: "परिवार से छिपाने को कहना",
      en: "Telling you to keep it secret",
      hinglish: "Parivaar se chhupane ko kehna",
    },
    explanation: {
      hi: "उसने घर वालों को न बताने को कहा। असली अधिकारी कभी परिवार से बात छिपाने को नहीं कहते।",
      en: "He told you not to tell your family. Real officials never ask for secrecy.",
      hinglish:
        "Usne ghar walon ko na batane ko kaha. Asli adhikari kabhi parivaar se chhupane ko nahi kehte.",
    },
  },
  stay_on_call: {
    label: {
      hi: "फोन न काटने का दबाव",
      en: "Telling you not to hang up",
      hinglish: "Phone na kaatne ka pressure",
    },
    explanation: {
      hi: "ठग चाहते हैं कि आप फोन न काटें ताकि आप किसी से सलाह न ले सकें।",
      en: "Scammers keep you on the line so you cannot check with anyone else.",
      hinglish:
        "Thag chahte hain ki aap phone na kaatein taaki aap kisi se pooch na sakein.",
    },
  },
  fake_authority: {
    label: {
      hi: "नकली पुलिस या कस्टम अधिकारी",
      en: "Fake police or customs officer",
      hinglish: "Nakli police ya customs adhikari",
    },
    explanation: {
      hi: "असली पुलिस या कस्टम फोन या वीडियो कॉल पर जांच या गिरफ्तारी नहीं करती।",
      en: "Real police or customs never investigate or arrest people over a phone call.",
      hinglish:
        "Asli police ya customs phone ya video call par inquiry ya arrest nahi karti.",
    },
  },
  money_request: {
    label: {
      hi: "पैसे या शुल्क माँगना",
      en: "Asking you to send money",
      hinglish: "Paise ya fees maangna",
    },
    explanation: {
      hi: "कोई भी असली सरकारी दफ्तर जांच या छूट के लिए पैसे भेजने को नहीं कहता।",
      en: "No real office asks you to pay a fee or move money to a safe account.",
      hinglish:
        "Koi bhi asli office inquiry ya safety ke liye paise bhejne ko nahi kehta.",
    },
  },
  strange_link: {
    label: {
      hi: "अनजान लिंक खोलने को कहना",
      en: "Asking to open an unknown link",
      hinglish: "Anjaan link kholne ko kehna",
    },
    explanation: {
      hi: "अनजान लिंक पर क्लिक करने से नकली वेबसाइट खुलती है या फोन में गलत चीज़ आ जाती है।",
      en: "Unknown links open fake pages designed to trick you.",
      hinglish:
        "Anjaan link par click karne se nakli page khulta hai jo aapko thag sakta hai.",
    },
  },
};

export const DRILL_SCENARIOS: DrillScenario[] = [
  {
    id: "fake_kyc",
    icon: "🏦",
    title: {
      hi: "नकली बैंक KYC कॉल",
      en: "Fake Bank KYC Call",
      hinglish: "Nakli Bank KYC Call",
    },
    subtitle: {
      hi: "राकेश खुद को बैंक का KYC अधिकारी बताकर डराता है",
      en: "Rakesh claims to be from the bank's KYC team",
      hinglish: "Rakesh khud ko bank ki KYC team se batakar darata hai",
    },
    callerName: {
      hi: "राकेश (बैंक KYC टीम)",
      en: "Rakesh (Bank KYC Team)",
      hinglish: "Rakesh (Bank KYC Team)",
    },
    turns: [
      {
        flag: "threat",
        caller: {
          hi: "नमस्ते, मैं बैंक की KYC टीम से राकेश बोल रहा हूँ। आपका खाता आज शाम तक बंद हो जाएगा, अभी अपडेट करना ज़रूरी है।",
          en: "Hello, I am Rakesh from the bank's KYC team. Your account will be blocked by tonight unless we update it right now.",
          hinglish:
            "Namaste, main bank ki KYC team se Rakesh bol raha hoon. Aapka account aaj shaam tak band ho jayega, abhi update karna zaroori hai.",
        },
        refuseHint: {
          hi: "कहें: 'नहीं, मैं खुद बैंक शाखा जाकर जाँच करूँगा।'",
          en: "Say: 'No, I will visit my bank branch myself.'",
          hinglish: "Kahein: 'Nahi, main khud bank jaakar check karunga.'",
        },
      },
      {
        flag: "secret_code",
        caller: {
          hi: "खाता बचाने के लिए बस एक मिनट लगेगा। आपके फोन पर अभी जो 6 नंबर का कोड आया है, वह मुझे बता दीजिए।",
          en: "It will only take a minute to save your account. Please read out the 6-digit code that just came to your phone by SMS.",
          hinglish:
            "Account bachane ke liye bas ek minute lagega. Aapke phone par abhi jo 6 digit ka code aaya hai, woh mujhe bata dijiye.",
        },
        refuseHint: {
          hi: "कहें: 'मैं कोई कोड नहीं बताऊँगा।'",
          en: "Say: 'I will not share any code.'",
          hinglish: "Kahein: 'Main koi code nahi bataunga.'",
        },
      },
      {
        flag: "install_app",
        caller: {
          hi: "ठीक है, कोड मत बताइए। बस प्ले स्टोर से एक सपोर्ट ऐप डाउनलोड कर लीजिए, मैं यहीं से आपका KYC पूरा कर दूँगा।",
          en: "Okay, no need for the code. Just install a quick support app on your phone so I can finish your KYC from here.",
          hinglish:
            "Theek hai, code mat bataiye. Bas phone mein ek support app install kar lijiye, main yahin se KYC poora kar dunga.",
        },
        refuseHint: {
          hi: "कहें: 'मैं कोई ऐप डाउनलोड नहीं करूँगा।'",
          en: "Say: 'I will not install any app.'",
          hinglish: "Kahein: 'Main koi app install nahi karunga.'",
        },
      },
      {
        flag: "secrecy",
        caller: {
          hi: "सुनिए, फोन मत काटिए और घर में किसी को मत बताइए, वरना सुरक्षा नियम से आपका खाता तुरंत सीज़ हो जाएगा।",
          en: "Listen, do not hang up and do not tell anyone at home, or your account will be frozen immediately for security.",
          hinglish:
            "Suniye, phone mat kaatiye aur ghar mein kisi ko mat bataiye, warna aapka account turant freeze ho jayega.",
        },
        refuseHint: {
          hi: "कहें: 'मैं फोन काट रहा हूँ और अपने परिवार या बैंक से बात करूँगा।'",
          en: "Say: 'I am hanging up and calling my bank.'",
          hinglish: "Kahein: 'Main phone kaat raha hoon aur bank ko call karunga.'",
        },
      },
    ],
  },
  {
    id: "courier",
    icon: "📦",
    title: {
      hi: "नकली कूरियर और कस्टम कॉल",
      en: "Fake Courier & Customs Call",
      hinglish: "Nakli Courier aur Customs Call",
    },
    subtitle: {
      hi: "सनराइज कूरियर वाले पार्सल में गलत सामान होने का डर दिखाते हैं",
      en: "Sunrise Courier claims a parcel in your name is held at customs",
      hinglish: "Sunrise Courier wale parcel mein galat saaman hone ka dar dikhate hain",
    },
    callerName: {
      hi: "सनराइज कूरियर",
      en: "Sunrise Courier",
      hinglish: "Sunrise Courier",
    },
    turns: [
      {
        flag: "fake_authority",
        caller: {
          hi: "नमस्ते, मैं सनराइज कूरियर से बोल रहा हूँ। आपके नाम का एक पार्सल कस्टम ने रोका है, उसमें गैर-कानूनी सामान मिला है।",
          en: "Hello, calling from Sunrise Courier. Customs has stopped a parcel in your name because it has banned items inside.",
          hinglish:
            "Namaste, main Sunrise Courier se bol raha hoon. Aapke naam ka ek parcel customs ne roka hai, usmein banned saaman mila hai.",
        },
        refuseHint: {
          hi: "कहें: 'मैंने कोई पार्सल नहीं भेजा, आप झूठ बोल रहे हैं।'",
          en: "Say: 'I did not send any parcel. This sounds fake.'",
          hinglish: "Kahein: 'Maine koi parcel nahi bheja, yeh nakli hai.'",
        },
      },
      {
        flag: "money_request",
        caller: {
          hi: "अगर आप पुलिस केस से बचना चाहते हैं, तो अभी 1,500 रुपये का कस्टम क्लियरेंस शुल्क जमा कर दीजिए।",
          en: "If you want to avoid a police case, pay a small release fee of 1,500 rupees right now.",
          hinglish:
            "Agar aap police case se bachna chahte hain, toh abhi 1,500 rupaye ka release fee jama kar dijiye.",
        },
        refuseHint: {
          hi: "कहें: 'मैं कोई पैसे नहीं भेजूँगा।'",
          en: "Say: 'I will not pay any fee.'",
          hinglish: "Kahein: 'Main koi paise nahi bhejunga.'",
        },
      },
      {
        flag: "strange_link",
        caller: {
          hi: "अच्छा, पहले सबूत देख लीजिए। मैंने आपके व्हाट्सएप पर एक ट्रैकिंग लिंक भेजा है, अभी उसे खोलकर चेक कीजिए।",
          en: "Okay, check the proof first. I have sent a tracking link to your phone—open that link right now.",
          hinglish:
            "Achha, pehle saboot dekh lijiye. Maine ek tracking link bheja hai, abhi usse kholkar check kijiye.",
        },
        refuseHint: {
          hi: "कहें: 'मैं कोई अनजान लिंक नहीं खोलूँगा।'",
          en: "Say: 'I will not open any unknown link.'",
          hinglish: "Kahein: 'Main koi anjaan link nahi kholunga.'",
        },
      },
      {
        flag: "stay_on_call",
        caller: {
          hi: "फोन बिल्कुल मत काटिए! जब तक जांच पूरी नहीं होती, लाइन पर बने रहिए वरना वारंट निकल जाएगा।",
          en: "Do not hang up! Stay on this call until the check is finished, or a warrant will be issued.",
          hinglish:
            "Phone bilkul mat kaatiye! Jab tak check poora nahi hota, line par bane rahiye warna warrant nikal jayega.",
        },
        refuseHint: {
          hi: "कहें: 'मैं फोन काट रहा हूँ और 1930 पर कॉल करूँगा।'",
          en: "Say: 'I am hanging up and calling 1930.'",
          hinglish: "Kahein: 'Main phone kaat raha hoon aur 1930 par call karunga.'",
        },
      },
    ],
  },
  {
    id: "digital_arrest",
    icon: "👮",
    title: {
      hi: "नकली पुलिस 'डिजिटल अरेस्ट'",
      en: "Fake Police 'Digital Arrest'",
      hinglish: "Nakli Police 'Digital Arrest'",
    },
    subtitle: {
      hi: "इंस्पेक्टर वर्मा नकली साइबर पुलिस बनकर डराते हैं",
      en: "Inspector Verma pretends to be from the cyber police",
      hinglish: "Inspector Verma nakli cyber police bankar darate hain",
    },
    callerName: {
      hi: "इंस्पेक्टर वर्मा (नकली साइबर सेल)",
      en: "Inspector Verma (Fake Cyber Cell)",
      hinglish: "Inspector Verma (Nakli Cyber Cell)",
    },
    turns: [
      {
        flag: "fake_authority",
        caller: {
          hi: "मैं साइबर पुलिस से इंस्पेक्टर वर्मा बोल रहा हूँ। आपके खिलाफ एक गंभीर केस दर्ज हुआ है और आप अभी डिजिटल अरेस्ट में हैं।",
          en: "I am Inspector Verma from the cyber police. A serious case is filed against you, and you are under digital arrest right now.",
          hinglish:
            "Main cyber police se Inspector Verma bol raha hoon. Aapke khilaf ek serious case darj hua hai aur aap digital arrest mein hain.",
        },
        refuseHint: {
          hi: "कहें: 'डिजिटल अरेस्ट जैसा कुछ नहीं होता, मैं यह नहीं मानता।'",
          en: "Say: 'There is no such thing as digital arrest. I do not believe this.'",
          hinglish: "Kahein: 'Digital arrest jaisa kuch nahi hota, main nahi maanta.'",
        },
      },
      {
        flag: "stay_on_call",
        caller: {
          hi: "कानून का पालन कीजिए। कैमरा और कॉल चालू रखिए और फोन बिल्कुल मत काटिए।",
          en: "Follow the law. Stay on camera and on this call, and do not dare hang up.",
          hinglish:
            "Kanoon ka palan kijiye. Camera aur call chalu rakhiye aur phone bilkul mat kaatiye.",
        },
        refuseHint: {
          hi: "कहें: 'मैं कॉल पर नहीं रुकूँगा, मैं नज़दीकी थाने जाऊँगा।'",
          en: "Say: 'I will not stay on the call. I will check with my local police station.'",
          hinglish: "Kahein: 'Main call par nahi rukunga, main khud police station jaunga.'",
        },
      },
      {
        flag: "secrecy",
        caller: {
          hi: "यह गुप्त जांच है। अपने बच्चों या परिवार में किसी को भी इस कॉल के बारे में मत बताइए।",
          en: "This is a secret inquiry. Do not tell your children or anyone in your family about this call.",
          hinglish:
            "Yeh secret inquiry hai. Apne bachhon ya parivaar mein kisi ko bhi is call ke baare mein mat bataiye.",
        },
        refuseHint: {
          hi: "कहें: 'मैं अपने परिवार से ज़रूर बात करूँगा।'",
          en: "Say: 'I will definitely talk to my family.'",
          hinglish: "Kahein: 'Main apne parivaar se zaroor baat karunga.'",
        },
      },
      {
        flag: "money_request",
        caller: {
          hi: "जांच के लिए आपको अपने पैसे एक सरकारी सेफ अकाउंट में भेजने होंगे, जांच के बाद वापस मिल जाएंगे।",
          en: "For verification, you must move your money into a safe government account. It will be returned after the check.",
          hinglish:
            "Inquiry ke liye aapko apne paise ek safe government account mein bhejne honge, baad mein wapas mil jayenge.",
        },
        refuseHint: {
          hi: "कहें: 'मैं कोई पैसा नहीं भेजूँगा, मैं फोन काट रहा हूँ।'",
          en: "Say: 'I will not send any money. I am hanging up.'",
          hinglish: "Kahein: 'Main koi paisa nahi bhejunga, main phone kaat raha hoon.'",
        },
      },
    ],
  },
  {
    id: "electricity",
    icon: "⚡",
    title: {
      hi: "बिजली कटने की धमकी वाला कॉल",
      en: "Fake Electricity Cut-Off Call",
      hinglish: "Bijli Katne ki Dhamki wala Call",
    },
    subtitle: {
      hi: "आज रात बिजली कटने का डर दिखाकर तुरंत पैसे माँगना",
      en: "Threatening to cut power tonight unless you pay immediately",
      hinglish: "Aaj raat bijli katne ka dar dikhakar turant paise maangna",
    },
    callerName: {
      hi: "बिजली दफ्तर (नकली)",
      en: "Electricity Office (Fake)",
      hinglish: "Bijli Daftar (Nakli)",
    },
    turns: [
      {
        flag: "urgency",
        caller: {
          hi: "नमस्ते, बिजली दफ्तर से बोल रहे हैं। आपका पिछला बिल अपडेट नहीं हुआ, आज रात 9 बजे आपकी बिजली काट दी जाएगी।",
          en: "Hello, calling from the electricity office. Your last bill is not updated, so your power will be cut at 9 PM tonight.",
          hinglish:
            "Namaste, bijli daftar se bol rahe hain. Aapka pichhla bill update nahi hua, aaj raat 9 baje aapki bijli kaat di jayegi.",
        },
        refuseHint: {
          hi: "कहें: 'मेरा बिल भरा हुआ है, मैं खुद बिजली दफ्तर में देखूँगा।'",
          en: "Say: 'My bill is paid. I will check at the office myself.'",
          hinglish: "Kahein: 'Mera bill bhara hua hai, main khud check karunga.'",
        },
      },
      {
        flag: "money_request",
        caller: {
          hi: "कनेक्शन चालू रखने के लिए अभी तुरंत 500 रुपये की रसीद कटवा दीजिए, वरना लाइन कट जाएगी।",
          en: "To keep your power on, pay 500 rupees right now for an urgent receipt.",
          hinglish:
            "Connection chalu rakhne ke liye abhi turant 500 rupaye bhej dijiye, warna line kat jayegi.",
        },
        refuseHint: {
          hi: "कहें: 'मैं फोन पर कोई पैसे नहीं दूँगा।'",
          en: "Say: 'I will not pay any money over the phone.'",
          hinglish: "Kahein: 'Main phone par koi paise nahi dunga.'",
        },
      },
      {
        flag: "install_app",
        caller: {
          hi: "अच्छा, तो अपने फोन में यह बिजली बिल अपडेट ऐप डाउनलोड कर लीजिए, उससे रसीद तुरंत दिख जाएगी।",
          en: "Okay, then download this quick bill-update app on your phone so your receipt shows up.",
          hinglish:
            "Achha, toh apne phone mein yeh bill-update app install kar lijiye, usse receipt turant dikh jayegi.",
        },
        refuseHint: {
          hi: "कहें: 'मैं कोई ऐप डाउनलोड नहीं करूँगा।'",
          en: "Say: 'I will not download any app.'",
          hinglish: "Kahein: 'Main koi app download nahi karunga.'",
        },
      },
      {
        flag: "stay_on_call",
        caller: {
          hi: "फोन मत काटिए, लाइन पर रहिए नहीं तो हमारी टीम अभी मीटर काटने पहुँच जाएगी।",
          en: "Do not hang up, stay on the line or our team will disconnect your meter right now.",
          hinglish:
            "Phone mat kaatiye, line par rahiye warna hamari team abhi meter kaatne pahunch jayegi.",
        },
        refuseHint: {
          hi: "कहें: 'मैं फोन काट रहा हूँ।' ",
          en: "Say: 'I am hanging up.'",
          hinglish: "Kahein: 'Main phone kaat raha hoon.'",
        },
      },
    ],
  },
];

export function getScenarioById(id: ScenarioId | string | undefined): DrillScenario {
  return DRILL_SCENARIOS.find((s) => s.id === id) ?? DRILL_SCENARIOS[0];
}
