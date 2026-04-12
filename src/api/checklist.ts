import type { ScanResponse } from '../types/analysis';
import type {
  ChecklistTab,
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

  exportPDF: async (_checklistData: ChecklistTab[]): Promise<{ success: boolean; downloadUrl?: string }> => {
    throw new Error('PDF 내보내기 기능은 현재 준비 중입니다.');
  },

  sendEmail: async (
    _email: string,
    _checklistData: ChecklistTab[],
  ): Promise<{ success: boolean; message: string }> => {
    throw new Error('이메일 전송 기능은 현재 준비 중입니다.');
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

  exportAnalysisPDF: async (
    _analysisResult: unknown,
    _fileKey?: string,
  ): Promise<{ success: boolean; downloadUrl?: string; message?: string }> => {
    throw new Error('분석 결과 PDF 저장 기능은 현재 준비 중입니다.');
  },

  sendAnalysisEmail: async (
    _analysisResult: unknown,
    _fileKey?: string,
  ): Promise<{ success: boolean; downloadUrl?: string; message?: string }> => {
    throw new Error('분석 결과 이메일 전송 기능은 현재 준비 중입니다.');
  },
};
