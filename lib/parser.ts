// Quick Parser: bóc tách "35k ca phe" -> { amount: 35000, note: "ca phe", suggestedCategory: "Ăn uống" }
// Hỗ trợ: 35k=35.000, 1m5=1.500.000, 2tr=2.000.000, 500.000=500.000, 500=500
// ≈ 35k ca phe -> { amount: 35000, note: "ca phe", suggestedCategory: "Ăn uống" }
// Hỗ trợ: 35k=35.000, 1m5=1.500.000, 2tr=2.000.000, 500.000=500.000, 500=500

const AMOUNT_RE = /(\d[\d.,]{0,10})\s?([kmbtr]?)(\d{1,2})?/i;

function computeAmount(numPart: string, unit: string, tail: string): number {
  const s = numPart.trim();

  // Phân biệt dấu thập phân (1-2 chữ số) và dấu phân nhóm (3 chữ số như 500.000)
  const trailing = s.match(/[.,](\d{1,3})$/);
  let base = 0;
  if (trailing && trailing[1].length <= 2) {
    const whole = s.slice(0, s.length - trailing[0].length).replace(/[.,]/g, "");
    base = Number(whole + "." + trailing[1]);
  } else {
    base = Number(s.replace(/[.,]/g, ""));
  }

  if (tail) {
    base = Number(base.toString()) + parseFloat("0." + tail);
  }

  const u = unit.toLowerCase();
  let multiplier = 1;
  if (u === "k") multiplier = 1000;
  else if (u === "m" || u === "t") multiplier = 1_000_000;
  else if (u === "b") multiplier = 1_000_000_000;

  return Math.round(base * multiplier);
}

export function parseQuickAmount(raw: string): number | null {
  const match = raw.match(AMOUNT_RE);
  if (!match) return null;
  return computeAmount(match[1] ?? "0", match[2] ?? "", match[3] ?? "");
}

const KEYWORD_MAP: { keywords: string[]; category: string }[] = [
  {
    keywords: ["cà phê", "cafe", "cơm", "ăn", "bún", "phở", "trà sữa", "sữa", "nước", "bánh"],
    category: "Ăn uống",
  },
  {
    keywords: ["xe", "xăng", "grab", "taxi", "bus", "vé xe", "be"],
    category: "Di chuyển",
  },
  {
    keywords: ["nhà", "thuê", "chung cư", "trọ"],
    category: "Nhà ở",
  },
  {
    keywords: ["điện", "nước", "internet", "hóa đơn", "wifi", "mạng"],
    category: "Hóa đơn",
  },
  {
    keywords: ["quần", "áo", "giày", "sắm", "shop", "shopping"],
    category: "Mua sắm",
  },
  {
    keywords: ["phim", "karaoke", "game", "concert", "net"],
    category: "Giải trí",
  },
  {
    keywords: ["thuốc", "bệnh", "viện", "khám", "vitamin"],
    category: "Y tế",
  },
  {
    keywords: ["sách", "học", "khóa", "lớp", "tiếng anh"],
    category: "Giáo dục",
  },
  {
    keywords: ["du lịch", "máy bay", "khách sạn", "ticket"],
    category: "Du lịch",
  },
  {
    keywords: ["lương", "lãnh", "thưởng"],
    category: "Lương",
  },
];

export function suggestCategory(note: string): string | null {
  const norm = normalize(note);
  for (const item of KEYWORD_MAP) {
    if (item.keywords.some((k) => norm.includes(normalize(k)))) {
      return item.category;
    }
  }
  return null;
}

function normalize(s: string) {
  return s
    .toLowerCase()
    .replace(/đ/g, "d")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

export type ParseResult = {
  amount: number | null;
  note: string;
  suggestedCategory: string | null;
};

export function parseQuickInput(raw: string): ParseResult {
  const trimmed = raw.trim();
  if (!trimmed) return { amount: null, note: "", suggestedCategory: null };

  const match = trimmed.match(AMOUNT_RE);
  let amount: number | null = null;
  let note = trimmed;

if (match && match.index !== undefined) {
      amount = computeAmount(match[1] ?? "0", match[2] ?? "", match[3] ?? "");
      const token = match[0];
      note = (
        trimmed.slice(0, match.index) +
        " " +
        trimmed.slice(match.index + token.length)
      )
        .replace(/\s+/g, " ")
        .trim();
      // Xóa từ tiền tệ đứng riêng như "đ", "vnd", "vnđ", "đồng" (vd: "35k đ")
      if (/^(đ|vnd|vnđ|đồng)$/i.test(note)) note = "";
    }

  return {
    amount,
    note,
    suggestedCategory: note ? suggestCategory(note) : null,
  };
}