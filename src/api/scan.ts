import type { ScanResponse } from '../types/analysis';
import {
  createLegacyFailureScanResponse,
  LEGACY_TEST_USER_ID,
  normalizeLegacyScanResponse,
  postLegacyScanMultipart,
} from './legacy';

export type LegacyScanDocumentType = '등기부등본' | '임대차계약서' | '건축물대장';

export const scanAPI = {
  scanDocuments: async (
    files: File[],
    email?: string,
    docType?: LegacyScanDocumentType,
    userId: string = LEGACY_TEST_USER_ID,
  ): Promise<ScanResponse> => {
    try {
      const formData = new FormData();
      formData.append('actionType', 'scanDocuments');
      formData.append('userId', userId);

      if (email) {
        formData.append('email', email);
      }

      if (docType) {
        formData.append('docType', docType);
      }

      files.forEach((file) => {
        formData.append('file0', file);
      });

      const response = await postLegacyScanMultipart(formData);

      return normalizeLegacyScanResponse(response, {
        fallbackMessage: '문서 분석 요청이 접수되었습니다.',
        fallbackSummary:
          '현재는 레거시 분석 접수 흐름만 연결되어 있으며 상세 결과 조회는 아직 화면에 연결되지 않았습니다.',
      });
    } catch (error) {
      console.error('Failed to request legacy document scan:', error);
      return createLegacyFailureScanResponse('문서 분석 서비스와 연결할 수 없습니다.');
    }
  },
};
