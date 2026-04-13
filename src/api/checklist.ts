import type { ScanResponse } from '../types/analysis';
import type {
  InsuranceCheckResponse,
  RiskAnalysisRequest,
  RiskCheckResponse,
} from '../types/checklist';

export type LegacyDocumentType = '임대차계약서' | '등기부등본' | '건축물대장';

type LegacyRiskResponse = RiskCheckResponse & {
  result: RiskCheckResponse['result'] & {
    extraToWarning_만원: number;
    extraToDanger_만원: number;
    mortgageMessage: string;
  };
};

export const checklistAPI = {
  analyzeDocuments: async (_files: File[], _docType: LegacyDocumentType): Promise<ScanResponse> => {
    throw new Error('문서 분석 기능은 현재 준비 중입니다.');
  },

  checkInsurance: async (
    _registryFile: File,
    _buildingFile: File,
    _deposit: number,
  ): Promise<InsuranceCheckResponse> => {
    throw new Error('보증보험 점검 기능은 현재 준비 중입니다.');
  },

  analyzeRisk: async (_propertyInfo: RiskAnalysisRequest): Promise<LegacyRiskResponse> => {
    throw new Error('위험도 분석 기능은 현재 준비 중입니다.');
  },

};
