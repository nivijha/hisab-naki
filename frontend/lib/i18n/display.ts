import type { AppLanguage } from './language';

const DEVANAGARI_TO_LATIN: Record<string, string> = {
  'अ':'a','आ':'aa','इ':'i','ई':'ee','उ':'u','ऊ':'oo','ऋ':'ri','ए':'e','ऐ':'ai','ओ':'o','औ':'au',
  'क':'k','ख':'kh','ग':'g','घ':'gh','ङ':'ng','च':'ch','छ':'chh','ज':'j','झ':'jh','ञ':'ny',
  'ट':'t','ठ':'th','ड':'d','ढ':'dh','ण':'n','त':'t','थ':'th','द':'d','ध':'dh','न':'n',
  'प':'p','फ':'ph','ब':'b','भ':'bh','म':'m','य':'y','र':'r','ल':'l','व':'v','श':'sh','ष':'sh','स':'s','ह':'h',
  'ड़':'d','ढ़':'dh','ज़':'z','फ़':'f','ग़':'gh','क़':'q','ख़':'kh','य़':'yh',
  'ा':'a','ि':'i','ी':'ee','ु':'u','ू':'oo','ृ':'ri','े':'e','ै':'ai','ो':'o','ौ':'au','्':'','ं':'n','ः':'h','ँ':'n','़':'','ॉ':'o',
  '०':'0','१':'1','२':'2','३':'3','४':'4','५':'5','६':'6','७':'7','८':'8','९':'9','।':'.',' ':' ','-':'-','_':'_'
};

const LATIN_TO_DEVANAGARI: Array<[RegExp, string]> = [
  [/ksh/gi,'क्ष'],[/gya/gi,'ज्ञ'],[/tra/gi,'त्र'],[/shr/gi,'श्र'],
  [/aa/gi,'ा'],[/ee/gi,'ी'],[/oo/gi,'ू'],[/ai/gi,'ै'],[/au/gi,'ौ'],[/kh/gi,'ख'],[/gh/gi,'घ'],[/chh/gi,'छ'],[/ch/gi,'च'],[/jh/gi,'झ'],[/th/gi,'थ'],[/dh/gi,'ध'],[/ph/gi,'फ'],[/bh/gi,'भ'],[/sh/gi,'श'],[/ng/gi,'ङ'],[/ny/gi,'ञ'],
  [/a/gi,''],[/i/gi,'ि'],[/u/gi,'ु'],[/e/gi,'े'],[/o/gi,'ो'],
  [/k/gi,'क'],[/g/gi,'ग'],[/j/gi,'ज'],[/t/gi,'त'],[/d/gi,'द'],[/n/gi,'न'],[/p/gi,'प'],[/b/gi,'ब'],[/m/gi,'म'],[/y/gi,'य'],[/r/gi,'र'],[/l/gi,'ल'],[/v/gi,'व'],[/w/gi,'व'],[/s/gi,'स'],[/h/gi,'ह'],[/f/gi,'फ'],[/z/gi,'ज़'],[/q/gi,'क']
];

const INDEPENDENT_VOWELS: Record<string,string> = {'a':'अ','aa':'आ','i':'इ','ee':'ई','u':'उ','oo':'ऊ','e':'ए','ai':'ऐ','o':'ओ','au':'औ'};

function hasDevanagari(text: string) { return /[\u0900-\u097F]/.test(text); }
function hasLatin(text: string) { return /[A-Za-z]/.test(text); }

function titleCase(text: string) {
  return text.replace(/\b([a-z])/g, (m) => m.toUpperCase());
}

export function transliterateName(name: string, language: AppLanguage): string {
  if (!name) return name;
  if (language === 'en') {
    if (!hasDevanagari(name)) return name;
    let out = '';
    const chars = Array.from(name);
    for (let i = 0; i < chars.length; i++) {
      const ch = chars[i];
      const next = chars[i + 1];
      if ('अआइईउऊऋएऐओऔ'.includes(ch)) { out += DEVANAGARI_TO_LATIN[ch] ?? ch; continue; }
      if (DEVANAGARI_TO_LATIN[ch] && 'कखगघङचछजझञटठडढणतथदधनपफबभमयरलवशषसहड़ढ़ज़फ़ग़क़ख़य़'.includes(ch)) {
        let cons = DEVANAGARI_TO_LATIN[ch] ?? ch;
        if (next === '्') { out += cons; i += 1; continue; }
        if (next && 'ािीुूृेैोौॉ'.includes(next)) { out += cons; continue; }
        out += cons + 'a';
        continue;
      }
      out += DEVANAGARI_TO_LATIN[ch] ?? ch;
    }
    out = out.replace(/aa/g,'a').replace(/([bcdfghjklmnpqrstvwxyz])a(\s|$|-)/gi,'$1$2');
    return titleCase(out.replace(/\s+/g,' ').trim());
  }
  if (!hasLatin(name) || hasDevanagari(name)) return name;
  return name.split(/(\s+|-)/).map(part => {
    if (/^\s+$|-/.test(part) || !/[A-Za-z]/.test(part)) return part;
    let s = part.toLowerCase();
    // simple phonetic mapping: consonant+vowel matras, standalone vowels
    let out = '';
    let i = 0;
    while (i < s.length) {
      if (/\s|-/.test(s[i])) { out += s[i]; i++; continue; }
      const two = s.slice(i,i+2);
      const three = s.slice(i,i+3);
      const four = s.slice(i,i+4);
      const vowel4 = INDEPENDENT_VOWELS[four];
      const vowel3 = INDEPENDENT_VOWELS[three];
      const vowel2 = INDEPENDENT_VOWELS[two];
      const cons4 = {'ksh':'क्ष','gya':'ज्ञ','tra':'त्र','shr':'श्र'}[four];
      const cons3 = {'chh':'छ'}[three];
      const cons2 = {'kh':'ख','gh':'घ','ch':'च','jh':'झ','th':'थ','dh':'ध','ph':'फ','bh':'भ','sh':'श','ng':'ङ','ny':'ञ'}[two];
      const cons1: Record<string,string> = {k:'क',g:'ग',c:'क',j:'ज',t:'त',d:'द',n:'न',p:'प',b:'ब',m:'म',y:'य',r:'र',l:'ल',v:'व',w:'व',s:'स',h:'ह',f:'फ',z:'ज़',q:'क'};
      const pickCons = () => cons4 ? [cons4,4] : cons3 ? [cons3,3] : cons2 ? [cons2,2] : cons1[s[i]] ? [cons1[s[i]],1] : null;
      const pickVowel = (offset:number) => {
        const v4=s.slice(offset,offset+4), v3=s.slice(offset,offset+3), v2=s.slice(offset,offset+2), v1=s[offset];
        if (INDEPENDENT_VOWELS[v4]) return [INDEPENDENT_VOWELS[v4],4,'matra'];
        if (INDEPENDENT_VOWELS[v3]) return [INDEPENDENT_VOWELS[v3],3,'matra'];
        if (INDEPENDENT_VOWELS[v2]) return [INDEPENDENT_VOWELS[v2],2,'matra'];
        if (INDEPENDENT_VOWELS[v1]) return [INDEPENDENT_VOWELS[v1],1,'matra'];
        return null;
      };
      const matraMap: Record<string,string> = {'अ':'','आ':'ा','इ':'ि','ई':'ी','उ':'ु','ऊ':'ू','ए':'े','ऐ':'ै','ओ':'ो','औ':'ौ'};
      const cons = pickCons();
      if (cons) {
        const [c,clen]=cons as [string,number];
        const v = pickVowel(i+clen);
        if (v) {
          const [vv,vlen]=v as [string,number,string];
          out += c + (matraMap[vv] ?? '');
          i += clen + vlen;
        } else {
          // implicit a unless end or next consonant cluster heuristic
          const next = s[i+clen];
          if (!next || /\s|-/.test(next) || i+clen===s.length) out += c;
          else out += c + '्';
          i += clen;
        }
        continue;
      }
      if (vowel3) { out += vowel3; i+=3; continue; }
      if (vowel2) { out += vowel2; i+=2; continue; }
      if (INDEPENDENT_VOWELS[s[i]]) { out += INDEPENDENT_VOWELS[s[i]]; i++; continue; }
      out += part[i];
      i++;
    }
    return out;
  }).join('');
}

export function formatDisplayDate(value: string, language: AppLanguage) {
  return new Date(value).toLocaleString(language === 'hi' ? 'hi-IN' : 'en-IN', { dateStyle: 'medium', timeStyle: 'short' });
}

export function formatDisplayDateOnly(value: string | null | undefined, language: AppLanguage, fallback: string) {
  if (!value) return fallback;
  try {
    return new Date(value).toLocaleDateString(language === 'hi' ? 'hi-IN' : 'en-IN', { year: 'numeric', month: 'long', day: 'numeric' });
  } catch { return fallback; }
}
