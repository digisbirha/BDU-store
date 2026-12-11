const amharicAssistantPhrases = {
  'A Clerk assignment': 'የጸሐፊ ምደባ',
  'A Property Administrator': 'የንብረት አስተዳዳሪ',
  'Admin': 'አስተዳዳሪ',
  'Approval queue': 'የማጽደቅ ዝርዝር',
  'Approval queue is currently clear.': 'የማጽደቅ ዝርዝሩ በአሁኑ ጊዜ ባዶ ነው።',
  'Assets': 'ንብረቶች',
  'Clerk': 'ጸሐፊ',
  'Fact:': 'እውነታ፦',
  'Head': 'ኃላፊ',
  'Property Administrator': 'የንብረት አስተዳዳሪ',
  'Recommendation:': 'ምክር፦',
  'Requester': 'ጠያቂ',
  'Storekeeper': 'የመጋዘን ሠራተኛ',
  'active request': 'ንቁ ጥያቄ',
  'active requests': 'ንቁ ጥያቄዎች',
  'approval request': 'የማጽደቅ ጥያቄ',
  'approval requests': 'የማጽደቅ ጥያቄዎች',
  'asset availability': 'የንብረት መኖር',
  'asset follow-up': 'የንብረት ክትትል',
  'assets': 'ንብረቶች',
  'authorized approval flow': 'የተፈቀደ የማጽደቅ ሂደት',
  'authorized view': 'የተፈቀደ እይታ',
  'assigned requests': 'የተመደቡ ጥያቄዎች',
  'approval workflow': 'የማጽደቅ የሥራ ሂደት',
  'current system view': 'የአሁኑ የስርዓት እይታ',
  'department approval': 'የክፍል ማጽደቅ',
  'department-level': 'በክፍል ደረጃ',
  'department requests': 'የክፍል ጥያቄዎች',
  'document coverage': 'የሰነድ ሽፋን',
  'documentation': 'ሰነድ',
  'issue transaction': 'የአሰጣጥ ግብይት',
  'issue transactions': 'የአሰጣጥ ግብይቶች',
  'issue-slip documentation': 'የአሰጣጥ ሰነድ',
  'lost asset case': 'የጠፋ ንብረት ጉዳይ',
  'lost asset cases': 'የጠፉ ንብረት ጉዳዮች',
  'low-stock alert': 'የዝቅተኛ ክምችት ማንቂያ',
  'low-stock alerts': 'የዝቅተኛ ክምችት ማንቂያዎች',
  'low-stock item': 'ዝቅተኛ ክምችት ያለው እቃ',
  'low-stock items': 'ዝቅተኛ ክምችት ያላቸው እቃዎች',
  'material demand': 'የዕቃ ፍላጎት',
  'missing issue-slip documentation': 'የጎደለ የአሰጣጥ ሰነድ',
  'normal approval workflow': 'መደበኛ የማጽደቅ ሂደት',
  'operational signal': 'የሥራ ምልክት',
  'operational signals': 'የሥራ ምልክቶች',
  'overdue asset': 'የዘገየ ንብረት',
  'overdue assets': 'የዘገዩ ንብረቶች',
  'pending approval': 'በመጠባበቅ ላይ ያለ ማጽደቅ',
  'pending approvals': 'በመጠባበቅ ላይ ያሉ ማጽደቆች',
  'property authorization request': 'የንብረት ፈቃድ ጥያቄ',
  'property authorization requests': 'የንብረት ፈቃድ ጥያቄዎች',
  'request details': 'የጥያቄ ዝርዝሮች',
  'request history': 'የጥያቄ ታሪክ',
  'request status': 'የጥያቄ ሁኔታ',
  'requests': 'ጥያቄዎች',
  'stock availability': 'የክምችት መኖር',
  'stock movement': 'የክምችት እንቅስቃሴ',
  'stock signals': 'የክምችት ምልክቶች',
  'the highest-priority signal': 'ከፍተኛ ቅድሚያ ያለው ምልክት',
  'the normal workflow': 'መደበኛው የሥራ ሂደት',
  'the next best action': 'ቀጣዩ ተመራጭ እርምጃ',
  'the request details': 'የጥያቄው ዝርዝሮች',
  'the store issue process': 'የመጋዘን አሰጣጥ ሂደት',
  'verified operational data': 'የተረጋገጠ የሥራ መረጃ',
  'workspace': 'የሥራ ቦታ',
  'Hello.': 'ሰላም።',
  'I am ready to help with your': 'ለእርስዎ ለመርዳት ዝግጁ ነኝ፦',
  'Ask about requests, approvals, stock, assets, documents, or your next verified action.': 'ስለ ጥያቄዎች፣ ማጽደቆች፣ ክምችት፣ ንብረቶች፣ ሰነዶች ወይም ቀጣይ የተረጋገጠ እርምጃዎ ይጠይቁ።',
};

const isWordCharacter = (character) => Boolean(character && /[\p{L}\p{N}]/u.test(character));

const replacePhrase = (value, phrase, replacement) => {
  let start = 0;
  let index = value.indexOf(phrase, start);
  let result = '';

  while (index !== -1) {
    const before = value[index - 1];
    const after = value[index + phrase.length];
    result += value.slice(start, index);
    result += !isWordCharacter(before) && !isWordCharacter(after) ? replacement : phrase;
    start = index + phrase.length;
    index = value.indexOf(phrase, start);
  }

  return result + value.slice(start);
};

export const localizeAssistantAnswer = (answer, language = 'en') => {
  if (language !== 'am' || typeof answer !== 'string') return answer;
  return Object.entries(amharicAssistantPhrases)
    .sort(([left], [right]) => right.length - left.length)
    .reduce((translated, [phrase, replacement]) => replacePhrase(translated, phrase, replacement), answer);
};