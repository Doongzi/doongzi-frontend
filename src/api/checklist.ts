import { apiClient } from './index';
import type { ScanResponse } from '../types/analysis';
import type { ApiEnvelope } from '../types/common';
import type {
  InsuranceAnalysisData,
  InsuranceAnalysisRequest,
  InsuranceReportData,
  RiskAnalysisData,
  RiskAnalysisRequest,
  RiskReportData,
} from '../types/checklist';

export type LegacyDocumentType = '임대차계약서' | '등기부등본' | '건축물대장';

export const checklistAPI = {
  analyzeDocuments: async (_files: File[], _docType: LegacyDocumentType): Promise<ScanResponse> => {
    throw new Error('문서 분석 기능은 현재 준비 중입니다.');
  },

  /**
   * 깡통전세 위험도 분석.
   * - POST /nests/{nestId}/analysis/risk
   * - 시세·등기부 OCR은 백엔드가 둥지 단위로 조회하므로 클라이언트는 nestId만 넘긴다.
   * - 다가구일 때 senior_claim_amount(원)을 선택적으로 보낼 수 있다.
   */
  analyzeRisk: async (
    nestId: string,
    request: RiskAnalysisRequest = {},
  ): Promise<RiskAnalysisData> => {
    const response = await apiClient.post<ApiEnvelope<RiskAnalysisData>>(
      `/nests/${nestId}/analysis/risk`,
      {
        senior_claim_amount: request.senior_claim_amount ?? null,
      },
    );

    if (response.data.data === null) {
      throw new Error('위험도 분석 응답 데이터가 비어 있습니다.');
    }

    return response.data.data;
  },

  /**
   * 보증보험 가입 가능 여부 판정 (HUG 전세보증금반환보증 기준).
   * - POST /nests/{nestId}/analysis/insurance
   * - 시세·등기부 OCR·위반건축물 정보는 백엔드가 둥지 단위로 조회한다.
   * - 다가구일 때 senior_claim_amount(원, 선순위 임차인 보증금 합계)을 선택적으로 보낼 수 있다.
   * - 시세·OCR·건축물대장 정보가 부족하면 status=PENDING으로 반환된다.
   */
  analyzeInsurance: async (
    nestId: string,
    request: InsuranceAnalysisRequest = {},
  ): Promise<InsuranceAnalysisData> => {
    const response = await apiClient.post<ApiEnvelope<InsuranceAnalysisData>>(
      `/nests/${nestId}/analysis/insurance`,
      {
        senior_claim_amount: request.senior_claim_amount ?? null,
      },
    );

    if (response.data.data === null) {
      throw new Error('보증보험 분석 응답 데이터가 비어 있습니다.');
    }

    return response.data.data;
  },

  /**
   * 저장된 깡통전세 분석 결과(최신 1건) 조회.
   * - GET /nests/{nestId}/analysis/risk
   * - 분석 이력이 없으면 null 반환. 외부 API/쿨다운 영향 없음.
   */
  getRiskReport: async (nestId: string): Promise<RiskReportData | null> => {
    const response = await apiClient.get<ApiEnvelope<RiskReportData | null>>(
      `/nests/${nestId}/analysis/risk`,
    );
    return response.data.data;
  },

  /**
   * 저장된 보증보험 판정 결과(최신 1건) 조회.
   * - GET /nests/{nestId}/analysis/insurance
   * - 분석 이력이 없으면 null 반환. 외부 API/쿨다운 영향 없음.
   */
  getInsuranceReport: async (nestId: string): Promise<InsuranceReportData | null> => {
    const response = await apiClient.get<ApiEnvelope<InsuranceReportData | null>>(
      `/nests/${nestId}/analysis/insurance`,
    );
    return response.data.data;
  },
};
