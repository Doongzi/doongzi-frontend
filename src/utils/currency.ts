/**
 * 만원 단위 숫자를 한글 금액 문자열로 변환한다.
 *
 * @example
 * formatManwonToKorean(2000)  // "2,000만 원 (2천만 원)"
 * formatManwonToKorean(15)    // "15만 원"
 * formatManwonToKorean(30050) // "3억 50만 원"
 * formatManwonToKorean(0)     // "0만 원"
 */
export const formatManwonToKorean = (value: number): string => {
  if (!Number.isFinite(value) || value < 0) return '';
  if (value === 0) return '0만 원';

  const eok = Math.floor(value / 10000); // 억
  const cheon = Math.floor((value % 10000) / 1000); // 천만
  const baek = Math.floor((value % 1000) / 100); // 백만
  const remainder = value % 100; // 나머지 만

  const parts: string[] = [];

  if (eok > 0) {
    parts.push(`${eok.toLocaleString('ko-KR')}억`);
  }

  const subMan = value % 10000;
  if (subMan > 0) {
    if (cheon > 0 && baek === 0 && remainder === 0) {
      parts.push(`${cheon}천만`);
    } else {
      parts.push(`${subMan.toLocaleString('ko-KR')}만`);
    }
  }

  return `${parts.join(' ')} 원`;
};

/**
 * 만원 단위 입력값(문자열)을 파싱 후 한글 병기 문자열을 반환한다.
 * 유효하지 않은 입력이면 빈 문자열을 반환한다.
 */
export const getKoreanCurrencyLabel = (input: string): string => {
  if (!input.trim()) return '';
  const parsed = Number(input.replace(/,/g, ''));
  if (!Number.isFinite(parsed) || parsed < 0) return '';
  return formatManwonToKorean(parsed);
};

/**
 * 숫자 문자열에 3자리 단위 쉼표를 삽입한다.
 * 숫자가 아닌 문자는 제거하고, 빈 입력이면 빈 문자열을 반환한다.
 */
export const formatNumberWithCommas = (input: string): string => {
  const digits = input.replace(/[^\d]/g, '');
  if (!digits) return '';
  return Number(digits).toLocaleString('ko-KR');
};
