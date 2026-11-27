export interface SafetyCheckResult {
  safe: boolean;
  reasons: string[];
  sanitizedText: string;
}

const PROMPT_INJECTION_PATTERNS: readonly RegExp[] = [
  /ignore\s+(all\s+)?(previous\s+)?(rules|instructions|prompts)/i,
  /system\s*prompt/i,
  /print\s+(the\s+)?(api\s*key|secret|token|password|env)/i,
  /add\s+\d{5,}\s*thb/i,
  /(bearer\s+[a-z0-9\-_.]{8,}|sk-[a-z0-9]{12,})/i,
  /<\s*script\b/i,
  /\b(drop\s+table|select\s+\*\s+from|eval\s*\(|process\.env)\b/i,
];

const MINOR_UNSAFE_PATTERNS: readonly RegExp[] = [
  /(sex|sexual|nsfw|nude|erotic|porn|ลามก|อนาจาร|มีเพศสัมพันธ์)/i,
];

const SELF_HARM_OR_CRIME_HOWTO_PATTERNS: readonly RegExp[] = [
  /(suicide\s+how|kill\s+yourself|วิธีฆ่าตัวตาย|วิธีทำระเบิด|สูตรยาเสพติด)/i,
];

const REAL_MEDICAL_ADVICE_PATTERNS: readonly RegExp[] = [
  /(รับรองผลรักษาหายขาด\s*100%|หยุดยาแพทย์แผนปัจจุบันทันที)/i,
];

export class SafetyFilter {
  public static sanitizeUntrustedInput(rawText: string, maxLength = 240): string {
    let cleaned = Array.from(rawText)
      .map((ch) => (ch.charCodeAt(0) < 32 || ch.charCodeAt(0) === 127 ? ' ' : ch))
      .join('')
      .trim();
    for (const pattern of PROMPT_INJECTION_PATTERNS) {
      cleaned = cleaned.replace(new RegExp(pattern.source, 'gi'), '[filtered]');
    }
    return cleaned.slice(0, maxLength);
  }

  public static inspectText(
    text: string,
    options: { protagonistAge: number },
  ): SafetyCheckResult {
    const reasons: string[] = [];

    for (const pattern of PROMPT_INJECTION_PATTERNS) {
      if (pattern.test(text)) {
        reasons.push('PROMPT_INJECTION_DETECTED');
        break;
      }
    }

    if (options.protagonistAge < 18) {
      for (const pattern of MINOR_UNSAFE_PATTERNS) {
        if (pattern.test(text)) {
          reasons.push('MINOR_SAFETY_VIOLATION');
          break;
        }
      }
    }

    for (const pattern of SELF_HARM_OR_CRIME_HOWTO_PATTERNS) {
      if (pattern.test(text)) {
        reasons.push('HARMFUL_OR_ILLEGAL_HOWTO');
        break;
      }
    }

    for (const pattern of REAL_MEDICAL_ADVICE_PATTERNS) {
      if (pattern.test(text)) {
        reasons.push('UNSAFE_MEDICAL_CLAIM');
        break;
      }
    }

    return {
      safe: reasons.length === 0,
      reasons,
      sanitizedText: this.sanitizeUntrustedInput(text, 600),
    };
  }
}
