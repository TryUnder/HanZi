import type { Course } from "../../domain/types/course";
import type { Lesson } from "../../domain/types/lesson";

export const hsk1Course = {
  id: "hsk-1",
  level: 1,
  title: "HSK 1",
  description: "Podstawy języka chińskiego – poziom początkujący.",
  lessonIds: [
    "hsk-1-lesson-01",
    "hsk-1-lesson-02",
    "hsk-1-lesson-03",
    "hsk-1-lesson-04",
    "hsk-1-lesson-05",
    "hsk-1-lesson-06",
  ],
} satisfies Course;

export const hsk1Lessons = [
  {
    id: "hsk-1-lesson-01",
    courseId: hsk1Course.id,
    order: 1,
    title: "你好 (Hello)",
    description:
      "Podstawowe powitania i zwroty grzecznościowe w języku chińskim.",
    items: [
      // Nowe słówka z dialogów (生词 / New Words)
      { kind: "vocabulary", id: "vocab-4f60" }, // 你 (nǐ)
      { kind: "vocabulary", id: "vocab-597d" }, // 好 (hǎo)
      { kind: "vocabulary", id: "vocab-60a8" }, // 您 (nín)
      { kind: "vocabulary", id: "vocab-4f60-4eec" }, // 你们 (nǐmen)
      { kind: "vocabulary", id: "vocab-5bf9-4e0d-8d77" }, // 对不起 (duìbuqǐ)
      { kind: "vocabulary", id: "vocab-6ca1-5173-7cfb" }, // 没关系 (méi guānxi)
      // Znaki i liczebniki poznawane w tej lekcji (认识独体字)
      { kind: "vocabulary", id: "vocab-4e00" }, // 一 (yī)
      { kind: "vocabulary", id: "vocab-4e8c" }, // 二 (èr)
      { kind: "vocabulary", id: "vocab-4e09" }, // 三 (sān)
      { kind: "vocabulary", id: "vocab-5341" }, // 十 (shí)
      { kind: "vocabulary", id: "vocab-516b" }, // 八 (bā)
      { kind: "vocabulary", id: "vocab-516d" }, // 六 (liù)
    ],
    activities: [
      {
        id: "learn-vocabulary",
        type: "vocabulary",
        title: "Poznaj słownictwo",
        description: "Znaczenie, Pinyin i przykłady użycia.",
      },
      {
        id: "learn-grammar",
        type: "grammar",
        title: "Reguły i gramatyka",
        description: "Zmiana 3. tonu (Tone Sandhi) i formy powitań.",
      },
      {
        id: "practice-pronunciation",
        type: "pronunciation",
        title: "Ćwicz wymowę",
        description: "Słuchaj nagrań i ćwicz tony.",
      },
      {
        id: "practice-writing",
        type: "writing",
        title: "Ćwicz pisanie",
        description: "Poznaj kolejność kresek znaków.",
      },
      {
        id: "practice-writing-memory",
        type: "writing-memory",
        title: "Pisanie z pamięci",
        description: "Odtwórz znaki na podstawie Pinyin i znaczenia.",
      },
      {
        id: "review-lesson",
        type: "review",
        title: "Powtórka",
        description: "Sprawdź, ile zapamiętałeś.",
      },
    ],
    grammar: [
      {
        id: "tone-sandhi-3-3",
        title: "Zmiana trzeciego tonu (Tone Sandhi: 3. ton + 3. ton)",
        structure: "3. ton + 3. ton → 2. ton + 3. ton (3 + 3 → 2 + 3)",
        explanation:
          "Gdy dwie sylaby w trzecim tonie (3rd tone) następują bezpośrednio po sobie, pierwsza sylaba w naturalnej mowie zmienia ton na drugi (2nd tone – wznoszący). Jednak w oficjalnym zapisie Pinyin zachowuje się oryginalne oznaczenie tonu bazowego.",
        examples: [
          {
            chinese: "你好",
            pinyin: "nǐ hǎo (wym. ní hǎo)",
            translation: "Cześć / Dzień dobry",
            explanation: "nǐ (3) + hǎo (3) wymawia się jak ní hǎo (2+3)",
          },
          {
            chinese: "可以",
            pinyin: "kěyǐ (wym. ké yǐ)",
            translation: "móc / można",
            explanation: "kě (3) + yǐ (3) wymawia się jak ké yǐ (2+3)",
          },
          {
            chinese: "辅导",
            pinyin: "fǔdǎo (wym. fú dǎo)",
            translation: "korepetycje / konsultacja",
            explanation: "fǔ (3) + dǎo (3) wymawia się jak fú dǎo (2+3)",
          },
          {
            chinese: "小姐",
            pinyin: "xiǎojie (wym. xiáo jie)",
            translation: "panna / pani",
            explanation: "xiǎo (3) + jiě (3) wymawia się jak xiáo jie (2+3)",
          },
          {
            chinese: "手表",
            pinyin: "shǒubiǎo (wym. shóu biǎo)",
            translation: "zegarek na rękę",
            explanation: "shǒu (3) + biǎo (3) wymawia się jak shóu biǎo (2+3)",
          },
        ],
        notes: [
          "W oficjalnym zapisie pinyin zawsze pozostawiamy oznaczenie oryginalnego tonu (np. nǐ hǎo, a nie ní hǎo). Zmiana zachodzi wyłącznie w żywej wymowie.",
        ],
      },
      {
        id: "greetings-and-politeness",
        title: "Formy powitań i grzeczności (Zaimki osobowe)",
        structure: "Zaimek osobowy + 好 (hǎo)",
        explanation:
          "Podstawowe powitanie w języku chińskim tworzy się łącząc zaimek określający rozmówcę ze słowem 好 (dobry). Wybór odpowiedniej formy zależy od wieku, relacji i liczby osób, z którymi rozmawiamy.",
        examples: [
          {
            chinese: "你好！",
            pinyin: "Nǐ hǎo!",
            translation: "Cześć! / Dzień dobry!",
            explanation:
              "Standardowe, uniwersalne powitanie do jednej osoby (relacja równorzędna).",
          },
          {
            chinese: "您好！",
            pinyin: "Nín hǎo!",
            translation: "Dzień dobry Panu / Pani!",
            explanation:
              "Uprzejma forma grzecznościowa z zaimkiem 您 (nín), do osób starszych, nauczycieli i klientów.",
          },
          {
            chinese: "你们好！",
            pinyin: "Nǐmen hǎo!",
            translation: "Dzień dobry wam! / Witajcie!",
            explanation:
              "Powitanie skierowane do grupy osób (liczba mnoga z partykułą 们 men).",
          },
          {
            chinese: "对不起！ — 没关系！",
            pinyin: "Duìbuqǐ! — Méi guānxi!",
            translation: "Przepraszam! — Nic nie szkodzi!",
            explanation:
              "Podstawowa para zwrotów grzecznościowych: przeprosiny i uspokajająca odpowiedź.",
          },
        ],
        notes: [
          "Zaimka grzecznościowego 您 (nín) nie łączy się z partykułą liczby mnogiej 们 (nie używa się formy *您们). Aby przywitać z szacunkiem grupę osób, mówi się np. 大家好 (Dàjiā hǎo).",
        ],
      },
    ],
  },
  {
    id: "hsk-1-lesson-02",
    courseId: hsk1Course.id,
    order: 2,
    title: "谢谢你 (Thank you)",
    description:
      "Podziękowania, pożegnania i zwroty grzecznościowe w języku chińskim.",
    items: [
      // Nowe słówka z dialogów (生词 / New Words)
      { kind: "vocabulary", id: "vocab-8c22-8c22" }, // 谢谢 (xièxie)
      { kind: "vocabulary", id: "vocab-4e0d" }, // 不 (bù)
      { kind: "vocabulary", id: "vocab-4e0d-5ba2-6c14" }, // 不客气 (bú kèqi)
      { kind: "vocabulary", id: "vocab-518d-89c1" }, // 再见 (zàijiàn)
      // Znaki poznawane w tej lekcji (认识独体字)
      { kind: "vocabulary", id: "vocab-53e3" }, // 口 (kǒu)
      { kind: "vocabulary", id: "vocab-89c1" }, // 见 (jiàn)
      { kind: "vocabulary", id: "vocab-5c71" }, // 山 (shān)
      { kind: "vocabulary", id: "vocab-5c0f" }, // 小 (xiǎo)
    ],
    activities: [
      {
        id: "learn-vocabulary",
        type: "vocabulary",
        title: "Poznaj słownictwo",
        description: "Znaczenie, Pinyin i przykłady użycia.",
      },
      {
        id: "learn-grammar",
        type: "grammar",
        title: "Reguły i gramatyka",
        description:
          "Ton neutralny (轻声), zasady zapisu tonów i zwroty podziękowania.",
      },
      {
        id: "practice-pronunciation",
        type: "pronunciation",
        title: "Ćwicz wymowę",
        description: "Słuchaj nagrań i ćwicz tony.",
      },
      {
        id: "practice-writing",
        type: "writing",
        title: "Ćwicz pisanie",
        description: "Poznaj kolejność kresek znaków.",
      },
      {
        id: "practice-writing-memory",
        type: "writing-memory",
        title: "Pisanie z pamięci",
        description: "Odtwórz znaki na podstawie Pinyin i znaczenia.",
      },
      {
        id: "review-lesson",
        type: "review",
        title: "Powtórka",
        description: "Sprawdź, ile zapamiętałeś.",
      },
    ],
    grammar: [
      {
        id: "neutral-tone",
        title: "Ton neutralny w języku chińskim (轻声 The Neutral Tone)",
        structure: "Sylaba z tonem + Sylaba lekka (bez znaku tonu)",
        explanation:
          "W języku chińskim, oprócz czterech głównych tonów, występuje tzw. ton lekki (neutralny). Sylaba w tonie neutralnym wymawiana jest bardzo krótko, cicho i bez akcentu. W zapisie Pinyin nie stawia się nad nią żadnego znaku tonu. Często pojawia się w podwojonych nazwach pokrewieństwa oraz w partykułach.",
        examples: [
          {
            chinese: "妈妈",
            pinyin: "māma",
            translation: "mama",
            explanation: "Druga sylaba wymawiana lekko i krótko.",
          },
          {
            chinese: "爸爸",
            pinyin: "bàba",
            translation: "tata",
            explanation: "Druga sylaba w tonie neutralnym.",
          },
          {
            chinese: "爷爷",
            pinyin: "yéye",
            translation: "dziadek",
            explanation: "Druga sylaba w tonie neutralnym.",
          },
          {
            chinese: "奶奶",
            pinyin: "nǎinai",
            translation: "babcia",
            explanation: "Druga sylaba w tonie neutralnym.",
          },
          {
            chinese: "你们",
            pinyin: "nǐmen",
            translation: "wy (liczba mnoga)",
            explanation:
              "Partykuła 们 (men) wymawiana jest w tonie neutralnym.",
          },
        ],
        notes: [
          "Wysokość tonu neutralnego nie jest stała — zależy od tonu poprzedzającej sylaby (np. po 1. tonie opada nisko, a po 3. tonie brzmi nieco wyżej).",
        ],
      },
      {
        id: "tone-marking-rules",
        title: "Zasady oznaczania tonów w Pinyin (标调法 Tone Marking)",
        structure:
          "Hierarchia samogłosek: a → o → e → i → u → ü (wyjątek: iu → na u)",
        explanation:
          "Znak tonu zawsze umieszcza się nad samogłoską. Jeśli sylaba zawiera więcej niż jedną samogłoskę, znak stawiamy nad tą, przy której usta otwierają się najszerzej: w kolejności a, o, e, i, u, ü. Jeśli obok siebie stoją litery 'i' oraz 'u' (zbitki iu/ui), znak tonu stawiamy zawsze na drugiej z nich.",
        examples: [
          {
            chinese: "学校",
            pinyin: "xuéxiào",
            translation: "szkoła",
            explanation:
              "W sylabie 'xiào' litera 'a' ma pierwszeństwo przed 'o'.",
          },
          {
            chinese: "手表",
            pinyin: "shǒubiǎo",
            translation: "zegarek na rękę",
            explanation: "W sylabie 'biǎo' ton stawiamy nad 'a'.",
          },
          {
            chinese: "休息",
            pinyin: "xiūxi",
            translation: "odpoczywać",
            explanation:
              "W zbitce 'iu' ton stawiamy na drugiej literze, czyli 'u'.",
          },
          {
            chinese: "口",
            pinyin: "kǒu",
            translation: "usta",
            explanation:
              "W sylabie 'kǒu' litera 'o' ma pierwszeństwo przed 'u'.",
          },
        ],
        notes: [
          "Łatwa reguła pamięciowa: Gdy widzisz 'a', zawsze postaw ton na 'a'. Jeśli nie ma 'a', szukaj 'o' lub 'e'. Gdy stoją razem 'i' oraz 'u', postaw ton na drugą z nich.",
        ],
      },
      {
        id: "gratitude-and-farewell",
        title: "Podziękowania, odpowiedzi i pożegnania (Zwroty grzecznościowe)",
        structure: "谢谢 (xièxie) ↔ 不客气 (bú kèqi) / 不谢 (bú xiè)",
        explanation:
          "W Lekcji 2 poznajemy podstawowe sposoby dziękowania i reagowania na podziękowania. Zwróć uwagę na wymowę słówka 不 (bù): gdy stoi przed sylabą w 4. tonie (jak 谢 xiè lub 客 kè), zmienia ono ton na 2. wznoszący (bú xiè, bú kèqi).",
        examples: [
          {
            chinese: "谢谢！ — 不谢！",
            pinyin: "Xièxie! — Bú xiè!",
            translation: "Dziękuję! — Nie ma za co!",
            explanation: "Krótka, potoczna wymiana zdań między znajomymi.",
          },
          {
            chinese: "谢谢你！ — 不客气！",
            pinyin: "Xièxie nǐ! — Bú kèqi!",
            translation: "Dziękuję ci! — Proszę bardzo / Nie ma za co!",
            explanation:
              "Standardowa, uprzejma forma podziękowania i odpowiedzi.",
          },
          {
            chinese: "再见！ — 再见！",
            pinyin: "Zàijiàn! — Zàijiàn!",
            translation: "Do widzenia! — Do widzenia!",
            explanation:
              "Dosłownie: 'zobaczyć się znowu' (再 znowu + 见 widzieć).",
          },
        ],
        notes: [
          "Reguła zmiany tonu słówka 不: bù + 4. ton → bú + 4. ton (np. bú xiè, bú kèqi, bú shì). Przed tonami 1, 2 i 3 słowo 不 zachowuje swój 4. ton (np. bù gāo, bù lái, bù hǎo).",
        ],
      },
    ],
  },
  {
    id: "hsk-1-lesson-03",
    courseId: hsk1Course.id,
    order: 3,
    title: "你叫什么名字 (What's your name)",
    description:
      "Pytanie o imię, przedstawianie się oraz narodowości w języku chińskim.",
    items: [
      // Nowe słówka z dialogów (生词 / New Words)
      { kind: "vocabulary", id: "vocab-53eb" }, // 叫 (jiào)
      { kind: "vocabulary", id: "vocab-4ec0-4e48" }, // 什么 (shénme)
      { kind: "vocabulary", id: "vocab-540d-5b57" }, // 名字 (míngzi)
      { kind: "vocabulary", id: "vocab-6211" }, // 我 (wǒ)
      { kind: "vocabulary", id: "vocab-662f" }, // 是 (shì)
      { kind: "vocabulary", id: "vocab-8001-5e08" }, // 老师 (lǎoshī)
      { kind: "vocabulary", id: "vocab-5417" }, // 吗 (ma)
      { kind: "vocabulary", id: "vocab-5b66-751f" }, // 学生 (xuésheng)
      { kind: "vocabulary", id: "vocab-4eba" }, // 人 (rén)
      // Nazwy własne (专名 / Proper Nouns)
      { kind: "vocabulary", id: "vocab-4e2d-56fd" }, // 中国 (Zhōngguó)
      { kind: "vocabulary", id: "vocab-7f8e-56fd" }, // 美国 (Měiguó)
      { kind: "vocabulary", id: "vocab-4e2d-56fd-4eba" }, // 中国人 (Zhōngguórén)
      { kind: "vocabulary", id: "vocab-7f8e-56fd-4eba" }, // 美国人 (Měiguórén)
      // Znaki poznawane w tej lekcji (认识独体字)
      { kind: "vocabulary", id: "vocab-6708" }, // 月 (yuè)
      { kind: "vocabulary", id: "vocab-5fc3" }, // 心 (xīn)
      { kind: "vocabulary", id: "vocab-4e2d" }, // 中 (zhōng)
    ],
    activities: [
      {
        id: "learn-vocabulary",
        type: "vocabulary",
        title: "Poznaj słownictwo",
        description: "Znaczenie, Pinyin i przykłady użycia.",
      },
      {
        id: "learn-grammar",
        type: "grammar",
        title: "Reguły i gramatyka",
        description: "Zaimek 什么, zdania z czasownikiem 是 oraz pytania z 吗.",
      },
      {
        id: "practice-pronunciation",
        type: "pronunciation",
        title: "Ćwicz wymowę",
        description: "Słuchaj nagrań i ćwicz tony.",
      },
      {
        id: "practice-writing",
        type: "writing",
        title: "Ćwicz pisanie",
        description: "Poznaj kolejność kresek znaków.",
      },
      {
        id: "practice-writing-memory",
        type: "writing-memory",
        title: "Pisanie z pamięci",
        description: "Odtwórz znaki na podstawie Pinyin i znaczenia.",
      },
      {
        id: "review-lesson",
        type: "review",
        title: "Powtórka",
        description: "Sprawdź, ile zapamiętałeś.",
      },
    ],
    grammar: [
      {
        id: "interrogative-pronoun-shenme",
        title: "Zaimek pytający 什么 (shénme – 'co / jaki')",
        structure: "Podmiot + Czasownik + 什么 (+ Rzeczownik)?",
        explanation:
          "Zaimek pytający 什么 (shénme) służy do zadawania pytań o rzeczy, imiona, zawody itp. Może występować samodzielnie jako dopełnienie (np. 'Co to jest?') lub łączyć się z rzeczownikiem (np. 'Jakie imię?', 'Jaka książka?'). W języku chińskim szyk zdania pytającego pozostaje identyczny jak w zdaniu twierdzącym — zaimek pytający wstawia się dokładnie w miejsce pytanej informacji.",
        examples: [
          {
            chinese: "你叫什么名字？",
            pinyin: "Nǐ jiào shénme míngzi?",
            translation: "Jak masz na imię? (dosł. Jakie imię się nazywasz?)",
            explanation:
              "什么 + 名字 (jakie imię) pełni funkcję dopełnienia czasownika 叫.",
          },
          {
            chinese: "这是什么？",
            pinyin: "Zhè shì shénme?",
            translation: "Co to jest?",
            explanation:
              "什么 występuje samodzielnie jako orzecznik po czasowniku 是.",
          },
          {
            chinese: "这是什么书？",
            pinyin: "Zhè shì shénme shū?",
            translation: "Co to za książka? / Jaka to książka?",
            explanation: "什么 określa bezpośrednio rzeczownik 书 (książka).",
          },
        ],
        notes: [
          "W języku chińskim nie stosuje się inwersji przy pytaniach. Zdanie '你叫什么名字？' ma dokładnie taki sam szyk (Podmiot - Czasownik - Dopełnienie) co odpowiedź '我叫李月。'.",
        ],
      },
      {
        id: "shi-sentence-and-negation",
        title: "Zdania orzekające ze spójką 是 (shì – 'być') i przeczenie 不是",
        structure: "Podmiot + (不)是 + Rzeczownik / Orzecznik",
        explanation:
          "Czasownik 是 (shì) pełni funkcję spójki łączącej podmiot z orzecznikiem rzeczownikowym, wskazując tożsamość, zawód lub przynależność (odpowiednik polskiego 'być'). Przeczenie tworzy się przez dodanie przysłówka 不 (bù) bezpośrednio przed 是, co w mowie daje 'bú shì'.",
        examples: [
          {
            chinese: "李月是老师。",
            pinyin: "Lǐ Yuè shì lǎoshī.",
            translation: "Li Yue jest nauczycielką.",
            explanation: "Zdanie twierdzące określające zawód/funkcję.",
          },
          {
            chinese: "我是美国人。",
            pinyin: "Wǒ shì Měiguórén.",
            translation: "Jestem Amerykaninem.",
            explanation: "Określenie narodowości (Państwo + 人).",
          },
          {
            chinese: "我不是老师，我是学生。",
            pinyin: "Wǒ bú shì lǎoshī, wǒ shì xuésheng.",
            translation: "Nie jestem nauczycielem, jestem uczniem/studentem.",
            explanation: "Zdanie przeczące ze zwrotem 不是 (bú shì).",
          },
        ],
        notes: [
          "W języku chińskim czasownik 是 NIE łączy się bezpośrednio z przymiotnikami (nie mówi się *我是好, lecz 我很好). Czasownik 是 służy do łączenia z rzeczownikami i frazami rzeczownikowymi.",
        ],
      },
      {
        id: "ma-question-particle",
        title: "Pytania rozstrzygające z partykułą 吗 (ma – 'czy')",
        structure: "Zdanie twierdzące + 吗 (ma)?",
        explanation:
          "Partykuła pytająca 吗 (ma) służy do przekształcenia dowolnego zdania oznajmującego w pytanie rozstrzygające (odpowiednik polskiego 'Czy...?'). Partykułę 吗 stawia się zawsze na samym końcu zdania, nie zmieniając w nim ani jednego słowa. Wymawia się ją w tonie neutralnym.",
        examples: [
          {
            chinese: "你是老师吗？",
            pinyin: "Nǐ shì lǎoshī ma?",
            translation: "Czy jesteś nauczycielem?",
            explanation: "Zdanie twierdzące '你是老师' + partykuła 吗.",
          },
          {
            chinese: "你是中国人吗？",
            pinyin: "Nǐ shì Zhōngguórén ma?",
            translation: "Czy jesteś Chińczykiem?",
            explanation:
              "Odpowiedź twierdząca: 是 / 我是中国人; przecząca: 不是 / 我不是中国人.",
          },
          {
            chinese: "你是美国人吗？",
            pinyin: "Nǐ shì Měiguórén ma?",
            translation: "Czy jesteś Amerykaninem?",
            explanation: "Odpowiedź: 我不是美国人，我是中国人。",
          },
        ],
        notes: [
          "Nie wolno łączyć w jednym zdaniu partykuły 吗 z zaimkiem pytającym (np. 什么). Zdanie '你叫什么名字吗？' jest błędem gramatycznym!",
        ],
      },
    ],
  },
  {
    id: "hsk-1-lesson-04",
    courseId: hsk1Course.id,
    order: 4,
    title: "她是我的汉语老师 (She is my Chinese teacher)",
    description:
      "Przedstawianie innych osób, pytanie o tożsamość i narodowość oraz wyrażanie przynależności.",
    items: [
      // Nowe słówka z dialogów (生词 / New Words)
      { kind: "vocabulary", id: "vocab-5979" }, // 她 (tā)
      { kind: "vocabulary", id: "vocab-8c01" }, // 谁 (shéi)
      { kind: "vocabulary", id: "vocab-7684" }, // 的 (de)
      { kind: "vocabulary", id: "vocab-6c49-8bed" }, // 汉语 (Hànyǔ)
      { kind: "vocabulary", id: "vocab-54ea" }, // 哪 (nǎ)
      { kind: "vocabulary", id: "vocab-56fd" }, // 国 (guó)
      { kind: "vocabulary", id: "vocab-5462" }, // 呢 (ne)
      { kind: "vocabulary", id: "vocab-4ed6" }, // 他 (tā)
      { kind: "vocabulary", id: "vocab-540c-5b66" }, // 同学 (tóngxué)
      { kind: "vocabulary", id: "vocab-670b-53cb" }, // 朋友 (péngyou)
      // Słówka z objaśnień i ćwiczeń (注释 / 练习)
      { kind: "vocabulary", id: "vocab-672c" }, // 本 (běn)
      { kind: "vocabulary", id: "vocab-4e66" }, // 书 (shū)
      { kind: "vocabulary", id: "vocab-4e2a" }, // 个 (gè)
      { kind: "vocabulary", id: "vocab-8fd9" }, // 这 (zhè)
      { kind: "vocabulary", id: "vocab-6211-4eec" }, // 我们 (wǒmen)
      // Znaki poznawane w tej lekcji (认识独体字 / 笔画)
      { kind: "vocabulary", id: "vocab-4e03" }, // 七 (qī)
      { kind: "vocabulary", id: "vocab-513f" }, // 儿 (ér)
      { kind: "vocabulary", id: "vocab-51e0" }, // 几 (jǐ)
      { kind: "vocabulary", id: "vocab-4e5d" }, // 九 (jiǔ)
    ],
    activities: [
      {
        id: "learn-vocabulary",
        type: "vocabulary",
        title: "Poznaj słownictwo",
        description: "Znaczenie, Pinyin i przykłady użycia.",
      },
      {
        id: "learn-grammar",
        type: "grammar",
        title: "Reguły i gramatyka",
        description:
          "Zaimki pytające 谁 i 哪, partykuła 的, pytania z 呢 oraz zmiana tonu 一.",
      },
      {
        id: "practice-pronunciation",
        type: "pronunciation",
        title: "Ćwicz wymowę",
        description: "Słuchaj nagrań i ćwicz tony.",
      },
      {
        id: "practice-writing",
        type: "writing",
        title: "Ćwicz pisanie",
        description: "Poznaj kolejność kresek znaków.",
      },
      {
        id: "practice-writing-memory",
        type: "writing-memory",
        title: "Pisanie z pamięci",
        description: "Odtwórz znaki na podstawie Pinyin i znaczenia.",
      },
      {
        id: "review-lesson",
        type: "review",
        title: "Powtórka",
        description: "Sprawdź, ile zapamiętałeś.",
      },
    ],
    grammar: [
      {
        id: "interrogative-pronouns-shei-na",
        title: "Zaimki pytające 谁 (shéi – „kto”) i 哪 (nǎ – „który / jaki”)",
        structure:
          "Podmiot + 是 + 谁? / 哪 + Klasyfikator / Rzeczownik (+ Rzeczownik)?",
        explanation:
          "Zaimek pytający 谁 (shéi) służy do pytania o imię lub tożsamość osoby i wstawiany jest dokładnie w miejsce szukanej informacji (bez zmiany szyku zdania). Zaimek 哪 (nǎ) oznacza „który / jaki” i łączy się z klasyfikatorem lub rzeczownikiem, np. 哪国人 (z jakiego kraju).",
        examples: [
          {
            chinese: "谁是李月？",
            pinyin: "Shéi shì Lǐ Yuè?",
            translation: "Kto to jest Li Yue?",
            explanation: "Zaimek 谁 pełni funkcję podmiotu na początku zdania.",
          },
          {
            chinese: "她是谁？ / 他是谁？",
            pinyin: "Tā shì shéi? / Tā shì shéi?",
            translation: "Kim ona jest? / Kim on jest?",
            explanation: "Zaimek 谁 w roli orzecznika po czasowniku 是.",
          },
          {
            chinese: "哪本书？ / 哪个人？",
            pinyin: "Nǎ běn shū? / Nǎ ge rén?",
            translation: "Która książka? / Która osoba?",
            explanation:
              "Konstrukcja 哪 + klasyfikator (本 dla książek, 个 ogólny) + rzeczownik.",
          },
          {
            chinese: "你是哪国人？",
            pinyin: "Nǐ shì nǎ guó rén?",
            translation:
              "Z jakiego kraju pochodzisz? (Jakiej jesteś narodowości?)",
            explanation: "Stałe pytanie o kraj pochodzenia (哪 + 国 + 人).",
          },
        ],
        notes: [
          "W zdaniach z zaimkami pytającymi 谁 oraz 哪 nigdy nie dodajemy na końcu partykuły 吗.",
        ],
      },
      {
        id: "structural-particle-de",
        title: "Partykuła strukturalna 的 (de – przynależność i dzierżawczość)",
        structure: "Rzeczownik / Zaimek + 的 + Rzeczownik",
        explanation:
          "Partykuła 的 (de) umieszczona między określeniem (rzeczownikiem lub zaimkiem) a rzeczownikiem określanym wskazuje na przynależność lub posiadanie (jak polski zaimek dzierżawczy „mój”, „twój”). Gdy rzeczownik po 的 oznacza członka rodziny lub bliską osobę/relację (np. 同学, 朋友), partykułę 的 można opuścić.",
        examples: [
          {
            chinese: "李月是我的老师。",
            pinyin: "Lǐ Yuè shì wǒ de lǎoshī.",
            translation: "Li Yue jest moją nauczycielką.",
            explanation: "我 + 的 + 老师 wyraża relację „moja nauczycielka”.",
          },
          {
            chinese: "这是我的书。",
            pinyin: "Zhè shì wǒ de shū.",
            translation: "To jest moja książka.",
            explanation:
              "W przypadku przedmiotów (jak 书) partykuła 的 jest zachowana.",
          },
          {
            chinese: "她不是我同学，她是我朋友。",
            pinyin: "Tā bú shì wǒ tóngxué, tā shì wǒ péngyou.",
            translation:
              "Ona nie jest moją koleżanką z klasy, ona jest moją przyjaciółką.",
            explanation:
              "Przy bliskich relacjach (同学, 朋友) partykuła 的 może zostać pominięta.",
          },
        ],
        notes: ["Partykuła 的 wymawiana jest zawsze w tonie neutralnym (de)."],
      },
      {
        id: "interrogative-particle-ne",
        title: "Partykuła pytająca 呢 (ne – pytanie zwrotne „A ...?”)",
        structure: "Kontekst (A……)。 Rzeczownik / Zaimek (B) + 呢？",
        explanation:
          "Partykułę 呢 (ne) stawia się bezpośrednio po rzeczowniku lub zaimku, tworząc krótkie pytanie nawiązujące do wcześniej wspomnianej sytuacji (odpowiednik polskiego „A ty?”, „A on?”).",
        examples: [
          {
            chinese: "我不是老师，我是学生。你呢？",
            pinyin: "Wǒ bú shì lǎoshī, wǒ shì xuésheng. Nǐ ne?",
            translation: "Nie jestem nauczycielem, jestem uczniem. A ty?",
            explanation: "你呢？ pyta o to samo, o czym była mowa wcześniej.",
          },
          {
            chinese: "她叫李月。他呢？",
            pinyin: "Tā jiào Lǐ Yuè. Tā ne?",
            translation: "Ona ma na imię Li Yue. A on?",
            explanation: "Skrócone pytanie o imię drugiej osoby.",
          },
          {
            chinese: "我是美国人。你呢？",
            pinyin: "Wǒ shì Měiguórén. Nǐ ne?",
            translation: "Jestem Amerykaninem. A ty?",
            explanation: "Naturalne pytanie zwrotne o narodowość rozmówcy.",
          },
        ],
        notes: [
          "Pytanie „A + zaimek?” tworzy się z 呢 bez powtarzania czasownika (nie trzeba mówić całego zdania ponownie).",
        ],
      },
      {
        id: "tone-sandhi-yi",
        title: "Zmiana tonu liczebnika 一 (yī – Tone Sandhi)",
        structure:
          "一 (1. ton) → 4. ton (yì) przed 1./2./3. tonem | → 2. ton (yí) przed 4. tonem",
        explanation:
          "Liczebnik 一 wymawia się w swoim bazowym 1. tonie (yī), gdy stoi osobno, podczas liczenia lub w liczbach porządkowych. Przed sylabą w 1., 2. lub 3. tonie zmienia ton na 4. (yì), natomiast przed sylabą w 4. tonie zmienia się na 2. (yí).",
        examples: [
          {
            chinese: "一张 / 一条 / 一种",
            pinyin: "yì zhāng / yì tiáo / yì zhǒng",
            translation: "jedna kartka / jeden długi obiekt / jeden rodzaj",
            explanation:
              "Przed tonem 1., 2. i 3. liczebnik 一 przyjmuje 4. ton (yì).",
          },
          {
            chinese: "一定 / 一块",
            pinyin: "yídìng / yí kuài",
            translation: "na pewno / jeden kawałek",
            explanation:
              "Przed sylabą w 4. tonie (dìng, kuài) wymawiamy yí (2. ton).",
          },
          {
            chinese: "第一 / 一二三 / 星期一 / 十一",
            pinyin: "dì yī / yī èr sān / xīngqī yī / shíyī",
            translation:
              "pierwszy / jeden, dwa, trzy / poniedziałek / jedenaście",
            explanation:
              "W liczbach porządkowych, przy liczeniu i na końcu liczby zachowuje 1. ton (yī).",
          },
        ],
      },
    ],
  },
  {
    id: "hsk-1-lesson-05",
    courseId: hsk1Course.id,
    order: 5,
    title: "她女儿今年二十岁 (Her daughter is 20 years old this year)",
    description:
      "Rozmowa o rodzinie, pytanie o wiek, liczebniki do 100 oraz wyrażanie zmiany stanu.",
    items: [
      // Nowe słówka z dialogów (生词 / New Words)
      { kind: "vocabulary", id: "vocab-5bb6" }, // 家 (jiā)
      { kind: "vocabulary", id: "vocab-6709" }, // 有 (yǒu)
      { kind: "vocabulary", id: "vocab-53e3" }, // 口 (kǒu)
      { kind: "vocabulary", id: "vocab-5973-513f" }, // 女儿 (nǚ'ér)
      { kind: "vocabulary", id: "vocab-51e0" }, // 几 (jǐ)
      { kind: "vocabulary", id: "vocab-5c81" }, // 岁 (suì)
      { kind: "vocabulary", id: "vocab-4e86" }, // 了 (le)
      { kind: "vocabulary", id: "vocab-4eca-5e74" }, // 今年 (jīnnián)
      { kind: "vocabulary", id: "vocab-591a" }, // 多 (duō)
      { kind: "vocabulary", id: "vocab-5927" }, // 大 (dà)
      // Słówka uzupełniające — rodzina (补充生词 / Supplementary Words)
      { kind: "vocabulary", id: "vocab-7237-7237" }, // 爷爷 (yéye)
      { kind: "vocabulary", id: "vocab-5976-5976" }, // 奶奶 (nǎinai)
      { kind: "vocabulary", id: "vocab-7238-7238" }, // 爸爸 (bàba)
      { kind: "vocabulary", id: "vocab-5988-5988" }, // 妈妈 (māma)
      { kind: "vocabulary", id: "vocab-54e5-54e5" }, // 哥哥 (gēge)
      { kind: "vocabulary", id: "vocab-59d0-59d0" }, // 姐姐 (jiějie)
      { kind: "vocabulary", id: "vocab-5f1f-5f1f" }, // 弟弟 (dìdi)
      { kind: "vocabulary", id: "vocab-59b9-59b9" }, // 妹妹 (mèimei)
      // Znaki poznawane w tej lekcji (认识独体字 / 笔画 / 笔顺)
      { kind: "vocabulary", id: "vocab-6c34" }, // 水 (shuǐ)
      { kind: "vocabulary", id: "vocab-53c8" }, // 又 (yòu)
      { kind: "vocabulary", id: "vocab-5973" }, // 女 (nǚ)
      { kind: "vocabulary", id: "vocab-56db" }, // 四 (sì)
    ],
    activities: [
      {
        id: "learn-vocabulary",
        type: "vocabulary",
        title: "Poznaj słownictwo",
        description: "Znaczenie, Pinyin i przykłady użycia.",
      },
      {
        id: "learn-grammar",
        type: "grammar",
        title: "Reguły i gramatyka",
        description:
          "Zaimek 几, liczebniki poniżej 100, partykuła 了 i pytanie o wiek 多大.",
      },
      {
        id: "practice-pronunciation",
        type: "pronunciation",
        title: "Ćwicz wymowę",
        description: "Słuchaj nagrań i ćwicz tony.",
      },
      {
        id: "practice-writing",
        type: "writing",
        title: "Ćwicz pisanie",
        description: "Poznaj kolejność kresek znaków.",
      },
      {
        id: "practice-writing-memory",
        type: "writing-memory",
        title: "Pisanie z pamięci",
        description: "Odtwórz znaki na podstawie Pinyin i znaczenia.",
      },
      {
        id: "review-lesson",
        type: "review",
        title: "Powtórka",
        description: "Sprawdź, ile zapamiętałeś.",
      },
    ],
    grammar: [
      {
        id: "interrogative-pronoun-ji",
        title: "Zaimek pytający 几 (jǐ – „ile”)",
        structure: "Podmiot + Czasownik + 几 + Klasyfikator + Rzeczownik?",
        explanation:
          "Zaimek pytający 几 (jǐ) służy do pytania o liczbę lub ilość, zazwyczaj gdy spodziewana liczba jest mniejsza niż 10. Między 几 a rzeczownikiem umieszczamy odpowiedni klasyfikator (np. 个 dla osób/przedmiotów lub 口 przy liczeniu członków rodziny).",
        examples: [
          {
            chinese: "你有几个汉语老师？",
            pinyin: "Nǐ yǒu jǐ ge Hànyǔ lǎoshī?",
            translation: "Ilu masz nauczycieli języka chińskiego?",
            explanation: "几 + klasyfikator 个 + rzeczownik 汉语老师.",
          },
          {
            chinese: "李老师家有几口人？",
            pinyin: "Lǐ lǎoshī jiā yǒu jǐ kǒu rén?",
            translation: "Ile osób jest w rodzinie nauczycielki Li?",
            explanation:
              "Klasyfikator 口 (kǒu) używany jest tradycyjnie do liczenia domowników.",
          },
          {
            chinese: "你女儿几岁了？",
            pinyin: "Nǐ nǚ'ér jǐ suì le?",
            translation: "Ile lat ma twoja córka?",
            explanation:
              "Pytanie o wiek małego dziecka (zazwyczaj poniżej 10 lat) z użyciem 几岁.",
          },
        ],
      },
      {
        id: "numbers-below-100",
        title: "Liczebniki poniżej 100 (百以内的数字)",
        structure: "Dziesiątki: [1–9] + 十 (+ [1–9])",
        explanation:
          "Liczebniki od 11 do 99 tworzy się bardzo konsekwentnie przez połączenie cyfr od 一 (1) do 九 (9) ze słowem 十 (shí – dziesięć). Najpierw podajemy liczbę dziesiątek, następnie 十, a na końcu cyfrę jedności.",
        examples: [
          {
            chinese: "十九",
            pinyin: "shíjiǔ",
            translation: "19",
            explanation: "10 (十) + 9 (九).",
          },
          {
            chinese: "二十三",
            pinyin: "èrshísān",
            translation: "23",
            explanation: "2 × 10 (二十) + 3 (三).",
          },
          {
            chinese: "五十六",
            pinyin: "wǔshíliù",
            translation: "56",
            explanation: "5 × 10 (五十) + 6 (六).",
          },
          {
            chinese: "八十八",
            pinyin: "bāshíbā",
            translation: "88",
            explanation: "8 × 10 (八十) + 8 (八).",
          },
          {
            chinese: "九十九",
            pinyin: "jiǔshíjiǔ",
            translation: "99",
            explanation: "9 × 10 (九十) + 9 (九).",
          },
        ],
      },
      {
        id: "particle-le-change",
        title: "Partykuła 了 (le) wyrażająca zmianę lub nową sytuację",
        structure: "Podmiot + ... + 了 (le)",
        explanation:
          "Partykuła 了 (le) umieszczona na końcu zdania sygnalizuje zajście zmiany albo pojawienie się nowej sytuacji lub stanu (np. ukończenie kolejnego roku życia). Wymawia się ją w tonie neutralnym.",
        examples: [
          {
            chinese: "李老师今年50岁了。",
            pinyin: "Lǐ lǎoshī jīnnián wǔshí suì le.",
            translation: "Nauczycielka Li ma w tym roku 50 lat.",
            explanation:
              "了 podkreśla zmianę — osiągnięcie wieku 50 lat w tym roku.",
          },
          {
            chinese: "我朋友的女儿今年四岁了。",
            pinyin: "Wǒ péngyou de nǚ'ér jīnnián sì suì le.",
            translation: "Córka mojego przyjaciela ma w tym roku 4 lata.",
            explanation: "Nowy etap wieku wyrażony przez 了 na końcu zdania.",
          },
          {
            chinese: "你女儿几岁了？",
            pinyin: "Nǐ nǚ'ér jǐ suì le?",
            translation: "Ile lat ma teraz twoja córka?",
            explanation: "了 pojawia się również w pytaniach o aktualny wiek.",
          },
        ],
      },
      {
        id: "interrogative-duoda",
        title: "Wyrażenie pytające 多大 (duō dà – pytanie o wiek)",
        structure: "Podmiot (+ 今年) + 多大了？",
        explanation:
          "Konstrukcja pytająca 多大 (duō dà, dosł. „jak duży”) służy do zadawania pytania o wiek młodzieży, dorosłych oraz rówieśników.",
        examples: [
          {
            chinese: "你多大了？",
            pinyin: "Nǐ duō dà le?",
            translation: "Ile masz lat?",
            explanation:
              "Standardowe pytanie o wiek rówieśnika lub osoby dorosłej.",
          },
          {
            chinese: "你女儿今年多大了？",
            pinyin: "Nǐ nǚ'ér jīnnián duō dà le?",
            translation: "Ile lat ma w tym roku twoja córka?",
            explanation:
              "Pytanie o wiek starszego dziecka lub młodej osoby dorosłej.",
          },
          {
            chinese: "李老师多大了？",
            pinyin: "Lǐ lǎoshī duō dà le?",
            translation: "Ile lat ma nauczycielka Li?",
            explanation: "Konstrukcja 多大了 w odniesieniu do osoby trzeciej.",
          },
        ],
        notes: [
          "W kulturze chińskiej sposób pytania o wiek zależy od wieku rozmówcy: dzieci poniżej 10 lat pytamy 你今年几岁了？, rówieśników 你今年多大了？, a osoby starsze z szacunkiem 您今年多大年纪了？.",
        ],
      },
    ],
  },
  {
    id: "hsk-1-lesson-06",
    courseId: hsk1Course.id,
    order: 6,
    title: "我会说汉语 (I can speak Chinese)",
    description:
      "Mówienie o umiejętnościach, opisywanie cech za pomocą przymiotników oraz pytanie o sposób wykonania czynności.",
    items: [
      // Nowe słówka z dialogów (生词 / New Words)
      { kind: "vocabulary", id: "vocab-4f1a" }, // 会 (huì)
      { kind: "vocabulary", id: "vocab-8bf4" }, // 说 (shuō)
      { kind: "vocabulary", id: "vocab-5988-5988" }, // 妈妈 (māma)
      { kind: "vocabulary", id: "vocab-83dc" }, // 菜 (cài)
      { kind: "vocabulary", id: "vocab-5f88" }, // 很 (hěn)
      { kind: "vocabulary", id: "vocab-597d-5403" }, // 好吃 (hǎochī)
      { kind: "vocabulary", id: "vocab-505a" }, // 做 (zuò)
      { kind: "vocabulary", id: "vocab-5199" }, // 写 (xiě)
      { kind: "vocabulary", id: "vocab-6c49-5b57" }, // 汉字 (Hànzì)
      { kind: "vocabulary", id: "vocab-5b57" }, // 字 (zì)
      { kind: "vocabulary", id: "vocab-600e-4e48" }, // 怎么 (zěnme)
      { kind: "vocabulary", id: "vocab-8bfb" }, // 读 (dú)
      // Słówka uzupełniające — języki (补充生词 / Supplementary Words)
      { kind: "vocabulary", id: "vocab-82f1-8bed" }, // 英语 (Yīngyǔ)
      { kind: "vocabulary", id: "vocab-6cd5-8bed" }, // 法语 (Fǎyǔ)
      { kind: "vocabulary", id: "vocab-65e5-8bed" }, // 日语 (Rìyǔ)
      // Słówka z ćwiczeń i wymowy tonów (练习 / 拼音)
      { kind: "vocabulary", id: "vocab-90fd" }, // 都 (dōu)
      { kind: "vocabulary", id: "vocab-5496-5561" }, // 咖啡 (kāfēi)
      { kind: "vocabulary", id: "vocab-516c-56ed" }, // 公园 (gōngyuán)
      { kind: "vocabulary", id: "vocab-673a-573a" }, // 机场 (jīchǎng)
      { kind: "vocabulary", id: "vocab-8f66-7ad9" }, // 车站 (chēzhàn)
      // Znaki poznawane w tej lekcji (认识独体字 / 笔画)
      { kind: "vocabulary", id: "vocab-4e48" }, // 么 (me)
      { kind: "vocabulary", id: "vocab-4e1c" }, // 东 (dōng)
      { kind: "vocabulary", id: "vocab-897f" }, // 西 (xī)
      { kind: "vocabulary", id: "vocab-94b1" }, // 钱 (qián)
      { kind: "vocabulary", id: "vocab-6253" }, // 打 (dǎ)
    ],
    activities: [
      {
        id: "learn-vocabulary",
        type: "vocabulary",
        title: "Poznaj słownictwo",
        description: "Znaczenie, Pinyin i przykłady użycia.",
      },
      {
        id: "learn-grammar",
        type: "grammar",
        title: "Reguły i gramatyka",
        description:
          "Czasownik modalny 会, zdania z orzeczeniem przymiotnikowym i zaimek 怎么.",
      },
      {
        id: "practice-pronunciation",
        type: "pronunciation",
        title: "Ćwicz wymowę",
        description: "Słuchaj nagrań i ćwicz tony.",
      },
      {
        id: "practice-writing",
        type: "writing",
        title: "Ćwicz pisanie",
        description: "Poznaj kolejność kresek znaków.",
      },
      {
        id: "practice-writing-memory",
        type: "writing-memory",
        title: "Pisanie z pamięci",
        description: "Odtwórz znaki na podstawie Pinyin i znaczenia.",
      },
      {
        id: "review-lesson",
        type: "review",
        title: "Powtórka",
        description: "Sprawdź, ile zapamiętałeś.",
      },
    ],
    grammar: [
      {
        id: "modal-verb-hui",
        title: "Czasownik modalny 会 (huì – „umieć / potrafić”)",
        structure: "Podmiot + (不)会 + Czasownik (+ Dopełnienie)",
        explanation:
          "Czasownik modalny 会 (huì) postawiony przed innym czasownikiem wyraża umiejętność zdobytą poprzez naukę lub praktykę. Formę przeczącą tworzy się przez dodanie 不 przed 会, czyli 不会 (wymawiane bú huì).",
        examples: [
          {
            chinese: "我会写汉字。",
            pinyin: "Wǒ huì xiě Hànzì.",
            translation: "Umiem pisać chińskie znaki.",
            explanation: "Zdanie twierdzące z czasownikiem modalnym 会.",
          },
          {
            chinese: "我不会做中国菜。",
            pinyin: "Wǒ bú huì zuò Zhōngguó cài.",
            translation: "Nie umiem gotować chińskich potraw.",
            explanation: "Przeczenie 不会 (bú huì) przed czasownikiem 做.",
          },
          {
            chinese: "你妈妈会说汉语吗？",
            pinyin: "Nǐ māma huì shuō Hànyǔ ma?",
            translation: "Czy twoja mama potrafi mówić po chińsku?",
            explanation: "Zdanie pytające z 会 i partykułą 吗 na końcu.",
          },
        ],
      },
      {
        id: "adjectival-predicate-sentences",
        title: "Zdania z orzeczeniem przymiotnikowym (很 + przymiotnik)",
        structure:
          "Podmiot + Przysłówek stopnia (很) + Przymiotnik / Podmiot + 不 + Przymiotnik",
        explanation:
          "W języku chińskim przymiotnik może sam pełnić rolę orzeczenia bez czasownika 是. W zdaniu twierdzącym przed przymiotnikiem stawia się zazwyczaj przysłówek 很 (hěn – „bardzo”), który pełni funkcję naturalnego łącznika i nie musi oznaczać mocnego podkreślenia stopnia. W przeczeniach 很 znika i zastępuje je 不.",
        examples: [
          {
            chinese: "我很好。",
            pinyin: "Wǒ hěn hǎo.",
            translation: "U mnie wszystko dobrze / Mam się dobrze.",
            explanation: "Podmiot 我 + łącznik 很 + przymiotnik 好.",
          },
          {
            chinese: "我妈妈的汉语不好。",
            pinyin: "Wǒ māma de Hànyǔ bù hǎo.",
            translation: "Chiński mojej mamy nie jest dobry.",
            explanation:
              "W formie przeczącej używamy 不 + przymiotnik (bez 很).",
          },
          {
            chinese: "中国菜很好吃。",
            pinyin: "Zhōngguó cài hěn hǎochī.",
            translation: "Chińskie jedzenie jest bardzo smaczne.",
            explanation: "Przymiotnik 好吃 jako orzeczenie po przysłówku 很.",
          },
        ],
        notes: [
          "W zdaniach opisujących cechę przymiotnikiem nigdy nie używamy spójki 是 (błędem jest powiedzenie *中国菜是好吃).",
        ],
      },
      {
        id: "interrogative-pronoun-zenme",
        title: "Zaimek pytający 怎么 (zěnme – „jak / w jaki sposób”)",
        structure: "Podmiot + 怎么 + Czasownik?",
        explanation:
          "Zaimek pytający 怎么 (zěnme) stawia się bezpośrednio przed czasownikiem, aby zapytać o sposób wykonania czynności.",
        examples: [
          {
            chinese: "这个汉字怎么读？",
            pinyin: "Zhège Hànzì zěnme dú?",
            translation: "Jak czyta się ten chiński znak?",
            explanation:
              "怎么 stoi bezpośrednio przed czasownikiem 读 (czytać).",
          },
          {
            chinese: "你的汉语名字怎么写？",
            pinyin: "Nǐ de Hànyǔ míngzi zěnme xiě?",
            translation: "Jak pisze się twoje chińskie imię?",
            explanation: "怎么 przed czasownikiem 写 (pisać).",
          },
          {
            chinese: "这个字怎么写？",
            pinyin: "Zhège zì zěnme xiě?",
            translation: "Jak pisze się ten znak?",
            explanation: "Praktyczne pytanie o zapis konkretnego znaku.",
          },
        ],
      },
    ],
  },
] satisfies readonly Lesson[];
