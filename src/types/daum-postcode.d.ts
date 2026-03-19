interface DaumPostcodeAddressData {
  address: string;
  addressType: 'R' | 'J';
  userSelectedType: 'R' | 'J';
  bname: string;
  buildingName: string;
  apartment: 'Y' | 'N';
  zonecode: string;
  jibunAddress: string;
  roadAddress: string;
  autoJibunAddress: string;
  autoRoadAddress: string;
}

interface DaumPostcodeOptions {
  oncomplete: (data: DaumPostcodeAddressData) => void;
  onclose?: (state: string) => void;
  width?: string | number;
  height?: string | number;
}

interface DaumPostcodeInstance {
  open: () => void;
}

interface Window {
  daum?: {
    Postcode: new (options: DaumPostcodeOptions) => DaumPostcodeInstance;
  };
}
