import type { PostcodeSelectedAddress } from '../types/nestAddress';

const DAUM_POSTCODE_SCRIPT_ID = 'daum-postcode-script';
const DAUM_POSTCODE_SCRIPT_URL =
  'https://t1.daumcdn.net/mapjsapi/bundle/postcode/prod/postcode.v2.js';

export type AddressSearchResult = PostcodeSelectedAddress;

const loadDaumPostcodeScript = () =>
  new Promise<void>((resolve, reject) => {
    if (typeof window === 'undefined' || typeof document === 'undefined') {
      reject(new Error('주소 검색은 브라우저 환경에서만 사용할 수 있습니다.'));
      return;
    }

    if (window.daum?.Postcode) {
      resolve();
      return;
    }

    const existingScript = document.getElementById(DAUM_POSTCODE_SCRIPT_ID) as HTMLScriptElement | null;

    if (existingScript) {
      existingScript.addEventListener('load', () => resolve(), { once: true });
      existingScript.addEventListener(
        'error',
        () => reject(new Error('주소 검색 스크립트를 불러오지 못했습니다.')),
        { once: true },
      );
      return;
    }

    const script = document.createElement('script');
    script.id = DAUM_POSTCODE_SCRIPT_ID;
    script.src = DAUM_POSTCODE_SCRIPT_URL;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('주소 검색 스크립트를 불러오지 못했습니다.'));
    document.head.appendChild(script);
  });

export const openAddressSearch = async (): Promise<AddressSearchResult> => {
  await loadDaumPostcodeScript();

  if (!window.daum?.Postcode) {
    throw new Error('주소 검색 기능을 사용할 수 없습니다.');
  }

  return new Promise<AddressSearchResult>((resolve, reject) => {
    const postcode = new window.daum!.Postcode({
      oncomplete: (data) => {
        resolve({
          address: data.address,
          addressType: data.addressType,
          bname: data.bname,
          buildingName: data.buildingName,
          apartment: data.apartment,
          zonecode: data.zonecode,
          jibunAddress: data.jibunAddress,
          roadAddress: data.roadAddress || data.address,
        });
      },
      onclose: (state) => {
        if (state === 'FORCE_CLOSE') {
          reject(new Error('주소 검색 창이 닫혔습니다.'));
        }
      },
    });

    postcode.open();
  });
};
