// Shared fixed-step direction. Only cue identifiers, clocks and flags cross the wire.
(function (root) {
  const films = {
    arrival1: [
      [1, "Anne? O vuruşu bir daha yap!", "knock", "hands"],
      [
        2,
        "Nöbet defteri, son satır. İki küçük el. Bir boş kalıp.",
        "point",
        "sky",
      ],
      [0, "Bize cevap vermiyor. Aynı geceyi dövüyor.", "stoop", "face"],
    ],
    return1: [
      [2, "İşte o gece. Demir soğur, iz kalır.", "offer", "sky"],
      [0, "Bu benim avucum. Çanı ben çaldım.", "stoop", "hands"],
      [
        1,
        "Yanında benimki var. Eksik vuruşu vapurla saraya göndermişler.",
        "join",
        "wide",
      ],
    ],
    arrival2: [
      [2, "Son sefer. Buzun altında kelimeler ters sırada.", "point", "sky"],
      [1, "O cümleyi biliyorum. Lütfen, dinlemeyelim.", "stoop", "face"],
      [0, "Sen ne zamandır biliyorsun?", "startle", "wide"],
    ],
    return2: [
      [2, "Kayıkçının sesi… «Önce benim adımı silin.»", "offer", "sky"],
      [
        1,
        "Yıldız düşmeden söylemişti. Kendini suçlarsın diye sakladım.",
        "stoop",
        "face",
      ],
      [
        0,
        "Beni de susturdun. Devamını kum takviminde arayacağım.",
        "point",
        "wide",
      ],
    ],
    arrival3: [
      [0, "İki güneş. Aynı halatın iki ayrı gölgesi.", "point", "wide"],
      [
        2,
        "Biriniz ipi çekti. Biriniz çanı vurdu. Hangisi doğru?",
        "startle",
        "sky",
      ],
      [1, "Bu kez ikisini de dinle.", "offer", "face"],
    ],
    return3: [
      [1, "Seni kaybetmemek için halatı erken çektim.", "stoop", "face"],
      [0, "Ben de cevabı beklemedim.", "join", "hands"],
      [
        2,
        "Adını sabaha kadar verdi. Altı iskeleye haber saldı. Göğe bakın.",
        "point",
        "sky",
      ],
    ],
    arrival4: [
      [
        2,
        "Altı fener, altı tanık. Hangisine annem diyeceksiniz?",
        "point",
        "sky",
      ],
      [0, "Ben sesini hatırlıyorum.", "knock", "hands"],
      [1, "Ben yüzünü. Ama defterimde daha genç.", "offer", "face"],
    ],
    return4: [
      [
        2,
        "Birinin aklında kahkahası, diğerinde solaklığı kaldı.",
        "cheer",
        "sky",
      ],
      [1, "Tek bir resim seçersem beşini sileceğim.", "stoop", "hands"],
      [0, "Defteri aç. Altısının da dönmesini bekleyelim.", "join", "wide"],
    ],
    arrival5: [
      [
        2,
        "Son konuşmanızı sakladım. İsterseniz o sabah evde olacak.",
        "offer",
        "sky",
      ],
      [1, "Peki o günden sonra tanıdığımız insanlar?", "startle", "face"],
      [2, "Hiç yaşanmamış bir günü kim hatırlar?", "stoop", "sky"],
      [
        0,
        "Su… Kaydı bırak. Her iskeleye bir parçasını yollayalım.",
        "join",
        "hands",
      ],
    ],
    return5: [
      [
        2,
        "Kalıpta bir isim için yer vardı. Şimdi bin el izi var.",
        "offer",
        "sky",
      ],
      [1, "Artık şehir kimsenin adını almadan uyanabilir.", "cheer", "wide"],
      [0, "Kapıda biri var… İki kısa.", "knock", "hands"],
      [1, "Bir uzun. İçeriden. Beraber.", "join", "hands"],
      [
        0,
        "Son vapurun yolcuları! Hepsi annemden bir hikâye getirmiş.",
        "point",
        "sky",
      ],
      [1, "Girin. Sırayla anlatın. Vaktimiz var.", "wave", "wide"],
    ],

    call: [
      [0, "Su, duydun mu? İskele çanı!", "point", "sky"],
      [1, "O çanın dili yok. Annemle birlikte kayboldu.", "startle", "bell"],
      [0, "İki kısa, bir uzun… Annem kapıyı böyle çalardı.", "knock", "face"],
      [1, "Çatlağından korla su sızıyor. Ellerimizi seçti!", "join", "hands"],
      [0, "Şehirde onu bir biz hatırlıyoruz. Ben gidiyorum.", "step", "face"],
      [1, "Sence niye ayakkabılarımı giydim? Yürü.", "laugh", "wide"],
    ],
    gate: [
      [1, "Çocukken şu köprünün altına adımızı kazımıştık.", "point", "bell"],
      [0, "Benimki silinmiş. Su, bak… evler de kayboluyor.", "stoop", "hands"],
      [
        1,
        "Sıra bütün kıyıya gelmiş. Kayıkçıların sığınağına girelim.",
        "brace",
        "face",
      ],
    ],
    mural: [
      [
        0,
        "Annemle çalışan kayıkçılar! Selde bu çanı çalarlardı.",
        "point",
        "bell",
      ],
      [
        1,
        "Her vuruşta bir ad siliniyor. O yüzden kaçmışlar.",
        "startle",
        "bell",
      ],
      [0, "Son kayıkta iki çocuk var. Şu yamalı kol… benim.", "stoop", "face"],
      [
        1,
        "Biri koru tutuyor, öteki suyu. Tek başına dokunan yanmış.",
        "offer",
        "hands",
      ],
    ],
    pact: [
      [1, "Geçen sefer sana bekle dedim. Tek başına atladın.", "brace", "face"],
      [0, "Sen de ipi bileğine dolamışsın. İzi hâlâ orada.", "stoop", "hands"],
      [1, "Bu kez ucunu sen tutar mısın?", "offer", "hands"],
      [0, "İki kısa… Uzunu birlikte.", "join", "wide"],
    ],
    rain: [
      [0, "Bir damla bile yere düşmüyor.", "point", "sky"],
      [
        1,
        "Çünkü orman suyu yukarı çekiyor. Birinin ateşi var.",
        "startle",
        "bell",
      ],
      [0, "Ben değilim. Bu sefer gerçekten değilim.", "laugh", "face"],
    ],
    truth: [
      [1, "Yıldız düştüğünde çanı kim çalmış, görüyor musun?", "point", "bell"],
      [0, "İkimiz. Ama annem bizi kıyıya bırakmıştı.", "startle", "face"],
      [1, "Çan şehri kurtarmış. Bedeli annemin adıymış.", "stoop", "hands"],
      [0, "Ya o bizi artık hatırlamıyorsa?", "brace", "face"],
    ],
    vigil: [
      [
        2,
        "Şu küçücük koru görüyor musunuz? İçinde bir annenin sesi var.",
        "point",
        "sky",
      ],
      [0, "O bizim annemiz. Bir an olsun duysak...", "stoop", "face"],
      [
        1,
        "Kök Ana, bekle! Onu almaya değil, suyu geri getirmeye geldik.",
        "offer",
        "wide",
      ],
    ],
    dawn: [
      [2, "Suyu ben sakladım. Annenizin son anısı yanıyordu.", "point", "sky"],
      [1, "Bizi unuttu sanıyordum. Sesini ben unutmuşum.", "stoop", "face"],
      [0, "Ben de. Ama kapıyı nasıl çaldığını biliyoruz.", "knock", "hands"],
      [1, "İki kısa…", "offer", "hands"],
      [0, "Bir uzun.", "join", "bell"],
      [2, "Duydunuz mu? Dökümhaneden biri cevap verdi.", "cheer", "wide"],
    ],
  };
  const entries = {
    0: "call",
    1: "gate",
    2: "mural",
    3: "pact",
    10: "rain",
    13: "truth",
    14: "vigil",
  };
  const talk = {
    wheel: [
      [1, "Çarkın arkasında bir köprü var."],
      [0, "Hani şu üzerinden düşmediğimi söylediğim köprü mü?"],
    ],
    branch: [
      [0, "Şuradan kestireyim."],
      [1, "O kestirme seni dün de buraya getirdi."],
    ],
    tunnel: [[1, "Kök açıldı! Suyun altından sana bir yol bulacağım."]],
    stone: [
      [0, "Bu taşın altına ne koymuşlar?"],
      [1, "Tahminimce bir taş daha."],
    ],
    boil: [
      [0, "Islık çalan ben değilim."],
      [1, "İyi. Senin repertuvarında bu nota yok."],
    ],
    lens: [[1, "Işığı biraz çevir. Duvarın arkasında bir kıyı var."]],
    dawnLight: [[0, "Yağmur! Dur… niye yukarı yağıyor?"]],
    bridge: [
      [0, "Dalın ucunda bekliyorum."],
      [1, "Dalın da bundan haberi var mı?"],
    ],
    scale: [[1, "Ben basınca sen yükseliyorsun. Bir kez de tersi olsun."]],
    ash: [[0, "Şu koru tanıyorum. O gece avucumdaydı."]],
    mother: [[2, "Durun. O kor sönerse sesini bir daha duyamam."]],
    roots: [[0, "Bize saldırmıyor. Çanı koruyor!"]],
    heart: [[1, "İki yandan tutalım. Bu kez soğutacak kadar suyumuz var."]],
    rescue0: [
      [0, "Tuttum. Çekiyorum!"],
      [1, "Tamam… Biraz daha tut."],
    ],
    rescue1: [
      [1, "Yavaş. Önce ayağını bas."],
      [0, "İyi ki o ipi bırakmamışsın."],
    ],
    close0: [
      [1, "Az önce çok sessizdin."],
      [0, "Bağırmayı inişe saklıyordum."],
    ],
    close1: [
      [0, "Nefes al."],
      [1, "Alıyorum. Bir tanesini de sen al."],
    ],
    left: [
      [0, "Birbirimizi göremezsek iki kere vur."],
      [1, "Sen de bir kere cevap ver."],
    ],
    high: [[1, "Oradan iskeleyi görebiliyor musun?"]],
    wait0: [
      [0, "Buradayım. Acele etme."],
      [1, "Bunu senden duyacağımı hiç sanmazdım."],
    ],
    wait1: [[1, "Adımlarını duyuyorum. Beklerim."]],
    plate: [[0, "Suyun altından bir sandal çıktı. Bizimki!"]],
    relic: [[1, "Annemin yüksüğü! İçine iki harf kazımış."]],
    safe: [
      [0, "Şu sessizliği özlemişim."],
      [1, "Ben de. Biraz dinleyelim."],
    ],
    namesWake: [[1, "Yangının altında iki iz kaldı. Biri el, biri ip."]],
    current: [
      [0, "Korun içinden bir ses geldi."],
      [1, "Bu sefer ben de duydum."],
    ],
    flood: [[1, "Kazanı kaynatalım dedim. Uçuralım demedim."]],
    mirror: [[0, "Öbür göz de açıldı. Işığı sana çeviriyorum."]],
    tracks: [[1, "Sandallar hâlâ bağlı. Kayıkçılar yürüyerek gitmiş."]],
    rope: [[0, "Bak, ipte iki düğüm var. Biri senin boyunda."]],
    names: [[1, "Çanın altında altı sıra isim var. Bütün vadiler burada."]],
    cooled: [[0, "Birinin ayak izleri lavın ortasında bitiyor."]],
    hands: [[1, "İki el izi. Biz büyümüşüz, onlar aynı kalmış."]],
    whistle: [[0, "Bir zamanlar bu borulardan vapur saatini duyururlardı."]],
    ladder: [[1, "Dalları örmüşler. Bu orman eskiden bir tersaneymiş."]],
    tools: [[0, "İki kürek, tek sandal. Biri benimkinden de kısa."]],
    last: [[1, "Kabuğundaki çizgiler… Her biri birinin adı."]],
  };
  const marks = {
    0: [-2, 0, "boat", "tracks"],
    1: [8, 0, "rope", "rope"],
    2: [-8, 0, "wall", "names"],
    3: [0, 0, "rope", "whistle"],
    4: [-7, 2, "wall", "hands"],
    10: [0, 0, "boat", "ladder"],
    11: [9, 5, "balance", "tools"],
    12: [6, 0, "wall", "cooled"],
    13: [0, 0, "wall", "hands"],
    14: [0, 0, "roots", "last"],
  };
  const zone = (s) => 10 * s.id + s.room;
  const duration = (line) =>
    Math.max(144, Math.ceil((line[1].length + 8) * 3.65));
  function lineAt(lines, age) {
    let offset = 0;
    for (let index = 0; index < lines.length; index++) {
      const line = lines[index],
        len = duration(line);
      if (age < offset + len)
        return { index, line, len, elapsed: age - offset };
      offset += len;
    }
    return null;
  }
  const lengths = Object.fromEntries(
    Object.entries(films).map(([k, v]) => [
      k,
      v.reduce((n, l) => n + duration(l), 0),
    ]),
  );
  function read(s) {
    const r = s?.story;
    if (!r) return null;
    const id = r.cut || r.say;
    return id ? lineAt(r.cut ? films[id] : talk[id], r.age) : null;
  }
  function begin(r, cut) {
    if (!cut || r.done.includes(cut)) return;
    r.cut = cut;
    r.age = 0;
    r.votes = 0;
    r.say = null;
    r.queue = [];
  }
  function start(s) {
    if (s.id < 2 || s.arena) {
      s.story = {
        cut: null,
        age: 0,
        votes: 0,
        done: [],
        say: null,
        queue: [],
        heard: [],
        quiet: 0,
        wait: 0,
        checkpoint: zone(s),
        risk: 0,
      };
      begin(s.story, s.arena ? "arrival" + (s.id >> 1) : entries[zone(s)]);
    }
    return s;
  }
  function vote(s, seat, cut) {
    const r = s?.story;
    if (r?.cut && r.cut === cut && (seat === 0 || seat === 1))
      r.votes |= 1 << seat;
  }
  function queue(r, id, priority = 1) {
    if (
      !talk[id] ||
      r.heard.includes(id) ||
      r.say === id ||
      r.queue.some((v) => v[0] === id)
    )
      return;
    r.queue.push([id, priority, 0]);
    r.queue.sort((a, b) => b[1] - a[1]);
    r.queue.length = Math.min(3, r.queue.length);
  }
  function step(s, keys, physics) {
    const r = s.story;
    if (!r || s.won) {
      physics(s, keys);
      if (!r && s.arena) start(s);
      return;
    }
    if (r.cut) {
      if (++r.age >= lengths[r.cut] || r.votes === 3) {
        const end = r.cut === "dawn" || r.cut.startsWith("return");
        r.done.push(r.cut);
        r.cut = null;
        r.age = r.votes = 0;
        r.quiet = 40;
        if (end) s.won = true;
      }
      return;
    }
    r.queue = r.queue.filter((item) => ++item[2] < (item[1] >= 3 ? 660 : 330));
    const before = zone(s),
      open = s.open,
      phase = s.b?.phase,
      mark = s.rainmark,
      old = s.rescues;
    physics(s, keys);
    if (s.arena) {
      if (s.won) {
        s.won = false;
        begin(r, "return" + (s.id >> 1));
      }
      return;
    }
    if (s.won && s.id === 1 && !r.done.includes("dawn")) {
      s.won = false;
      begin(r, "dawn");
      return;
    }
    const z = zone(s);
    if (before !== z) {
      r.checkpoint = z;
      r.queue = [];
      r.wait = r.risk = 0;
      begin(r, entries[z]);
      if (r.cut) return;
      queue(r, { 4: "lens", 11: "scale", 12: "ash", 14: "mother" }[z], 4);
    }
    const [a, b] = s.p;
    if (
      s.rescues > old ||
      s.events.some((e) => e.k === "rescue" && e.t === s.t)
    )
      queue(r, a.haul ? "rescue1" : "rescue0", 3);
    if (s.b && phase !== s.b.phase)
      queue(r, [null, "roots", "heart"][s.b.phase], 4);
    if (!open && s.open)
      queue(
        r,
        {
          0: "wheel",
          1: "plate",
          2: "namesWake",
          3: "boil",
          4: "dawnLight",
          10: "bridge",
          11: "safe",
          12: "safe",
          13: "current",
        }[z],
        3,
      );
    if (s.secrets) queue(r, "relic", 3);
    if (!mark && s.rainmark) queue(r, "mirror", 2);
    if (s.vent) queue(r, "flood", 2);
    if (z === 1 && s.n[0].done) queue(r, "tunnel", 2);
    if (z === 2 && s.box?.held === 2) queue(r, "stone", 2);
    if (s.bypass > 0.45) queue(r, "branch");
    if (Math.abs(a.x - b.x) > 10) queue(r, "left");
    if (Math.abs(a.y - b.y) > 5) queue(r, "high");
    const [x, y, , clue] = marks[z] || [];
    if (
      s.t - s.since > 48 &&
      s.p.some((p) => !p.down && Math.hypot(p.x - x, p.y - y) < 2.4)
    )
      queue(r, clue, 2);
    for (let i = 0; i < 2; i++) {
      const p = s.p[i];
      if (p.down) r.risk &= ~(1 << i);
      else if (p.vy < -10 || p.hang) r.risk |= 1 << i;
      else if (p.on >= 0 && r.risk & (1 << i)) {
        queue(r, "close" + i, 2);
        r.risk &= ~(1 << i);
      }
    }
    const waiting = s.p.findIndex(
      (p) => p.on >= 0 && !p.down && Math.abs(p.v) < 0.1,
    );
    r.wait = waiting >= 0 && Math.abs(a.x - b.x) > 5 ? r.wait + 1 : 0;
    if (r.wait === 300) queue(r, "wait" + waiting);
    if (r.say) {
      // Never interrupt a line. Clear incidental follow-ups if a rescue or boss beat is waiting.
      const cue = read(s);
      if (
        r.queue[0]?.[1] >= 3 &&
        cue?.elapsed === cue?.len - 1 &&
        r.priority < 3
      ) {
        r.say = null;
        r.quiet = 12;
        r.age = 0;
        return;
      }
      r.age++;
      if (!read(s)) {
        r.say = null;
        r.age = 0;
        r.quiet = 80;
      }
    } else if (r.quiet > 0) r.quiet--;
    else if (r.queue.length && !a.down && !b.down) {
      [r.say, r.priority] = r.queue.shift();
      r.age = 0;
      r.heard.push(r.say);
    }
  }
  const api = { step, start, vote, read, films, lengths, marks, zone };
  if (typeof module !== "undefined") module.exports = api;
  else root.TempleStory = api;
})(globalThis);
