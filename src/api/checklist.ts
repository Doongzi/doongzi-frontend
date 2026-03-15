import type { ScanResponse } from '../types/analysis';
import type {
  ChecklistTab,
  InsuranceCheckItem,
  InsuranceCheckResponse,
  RiskAnalysisRequest,
  RiskCheckResponse,
} from '../types/checklist';
import {
  createLegacyFailureScanResponse,
  LEGACY_TEST_USER_ID,
  normalizeLegacyScanResponse,
  postLegacyChecklistJson,
  postLegacyScanMultipart,
} from './legacy';

export type LegacyDocumentType = '임대차계약서' | '등기부등본' | '건축물대장';

type LegacyRiskResponse = RiskCheckResponse & {
  result: RiskCheckResponse['result'] & {
    extraToWarning_만원: number;
    extraToDanger_만원: number;
    mortgageMessage: string;
  };
};

type UnknownRecord = Record<string, unknown>;

const isRecord = (value: unknown): value is UnknownRecord =>
  typeof value === 'object' && value !== null;

const isInsuranceItemArray = (value: unknown): value is InsuranceCheckItem[] => Array.isArray(value);

const createRiskFailureResponse = (message: string): LegacyRiskResponse => ({
  success: false,
  message,
  result: {
    riskLevel: 'warning',
    ratio: 0,
    message,
    graphData: {
      safeLine: 70,
      current: 0,
    },
    extraToWarning_만원: 0,
    extraToDanger_만원: 0,
    mortgageMessage: '',
  },
});

const createInsuranceFailureResponse = (message: string): InsuranceCheckResponse => ({
  success: false,
  message,
  results: [],
});

const normalizeInsuranceResponse = (payload: unknown): InsuranceCheckResponse => {
  if (isInsuranceItemArray(payload)) {
    return {
      success: true,
      message: '보증보험 점검 결과를 불러왔습니다.',
      results: payload,
    };
  }

  if (!isRecord(payload)) {
    return createInsuranceFailureResponse('보증보험 가능 여부를 확인하지 못했습니다.');
  }

  const results = isInsuranceItemArray(payload.results)
    ? payload.results
    : isInsuranceItemArray(payload.result)
      ? payload.result
      : undefined;

  return {
    success: typeof payload.success === 'boolean' ? payload.success : Boolean(results),
    message:
      typeof payload.message === 'string' && payload.message.trim()
        ? payload.message
        : results
          ? '보증보험 점검 결과를 불러왔습니다.'
          : '보증보험 가능 여부를 확인하지 못했습니다.',
    results,
    details: typeof payload.details === 'string' ? payload.details : undefined,
  };
};

const normalizeRiskResponse = (payload: unknown): LegacyRiskResponse => {
  if (!isRecord(payload) || !isRecord(payload.result)) {
    return createRiskFailureResponse('위험도 분석 결과를 불러오지 못했습니다.');
  }

  const result = payload.result;
  const graphData = isRecord(result.graphData) ? result.graphData : null;

  return {
    success: typeof payload.success === 'boolean' ? payload.success : true,
    message: typeof payload.message === 'string' ? payload.message : undefined,
    result: {
      riskLevel:
        result.riskLevel === 'safe' || result.riskLevel === 'warning' || result.riskLevel === 'danger'
          ? result.riskLevel
          : 'warning',
      ratio: typeof result.ratio === 'number' ? result.ratio : 0,
      message:
        typeof result.message === 'string' && result.message.trim()
          ? result.message
          : '위험도 분석 결과를 불러오지 못했습니다.',
      graphData:
        graphData &&
        typeof graphData.safeLine === 'number' &&
        typeof graphData.current === 'number'
          ? {
              safeLine: graphData.safeLine,
              current: graphData.current,
            }
          : {
              safeLine: 70,
              current: 0,
            },
      extraToWarning_만원:
        typeof result.extraToWarning_만원 === 'number' ? result.extraToWarning_만원 : 0,
      extraToDanger_만원:
        typeof result.extraToDanger_만원 === 'number' ? result.extraToDanger_만원 : 0,
      mortgageMessage: typeof result.mortgageMessage === 'string' ? result.mortgageMessage : '',
    },
  };
};

export const checklistAPI = {
  analyzeDocuments: async (files: File[], docType: LegacyDocumentType): Promise<ScanResponse> => {
    try {
      const formData = new FormData();
      formData.append('actionType', 'analyzeDocuments');
      formData.append('docType', docType);

      files.forEach((file) => {
        formData.append('file', file);
      });

      const response = await postLegacyScanMultipart(formData);

      return normalizeLegacyScanResponse(response, {
        fallbackMessage: `${docType} 분석 응답을 불러왔습니다.`,
        fallbackSummary: '현재는 레거시 분석 경로를 통해 요약 결과만 확인할 수 있습니다.',
      });
    } catch (error) {
      console.error('Failed to analyze legacy document:', error);
      return createLegacyFailureScanResponse(`${docType} 분석 서비스와 연결할 수 없습니다.`);
    }
  },

  exportPDF: async (checklistData: ChecklistTab[]): Promise<{ success: boolean; downloadUrl?: string }> => {
    try {
      const response = await postLegacyChecklistJson<{
        success?: boolean;
        downloadUrl?: string;
      }>({
        actionType: 'exportPDF',
        userId: LEGACY_TEST_USER_ID,
        checklistData,
      });

      return {
        success: response?.success ?? false,
        downloadUrl: response?.downloadUrl,
      };
    } catch (error) {
      console.error('Failed to export legacy checklist PDF:', error);
      return { success: false };
    }
  },

  sendEmail: async (
    email: string,
    checklistData: ChecklistTab[],
  ): Promise<{ success: boolean; message: string }> => {
    try {
      const response = await postLegacyChecklistJson<{
        success?: boolean;
        message?: string;
      }>({
        actionType: 'sendEmail',
        userId: LEGACY_TEST_USER_ID,
        email,
        checklistData,
      });

      return {
        success: response?.success ?? false,
        message: response?.message || '체크리스트 메일 전송에 실패했습니다.',
      };
    } catch (error) {
      console.error('Failed to send legacy checklist email:', error);
      return {
        success: false,
        message: '체크리스트 메일 전송에 실패했습니다.',
      };
    }
  },

  checkInsurance: async (
    registryFile: File,
    buildingFile: File,
    deposit: number,
  ): Promise<InsuranceCheckResponse> => {
    try {
      const formData = new FormData();
      formData.append('actionType', 'checkInsurance');
      formData.append('registry', registryFile);
      formData.append('building', buildingFile);
      formData.append('deposit', deposit.toString());

      const response = await postLegacyScanMultipart(formData);
      return normalizeInsuranceResponse(response);
    } catch (error) {
      console.error('Failed to check legacy insurance flow:', error);
      return createInsuranceFailureResponse('보증보험 점검 중 오류가 발생했습니다.');
    }
  },

  analyzeRisk: async (propertyInfo: RiskAnalysisRequest): Promise<LegacyRiskResponse> => {
    try {
      const response = await postLegacyChecklistJson({
        actionType: 'analyzeRisk',
        address: propertyInfo.address,
        deposit: propertyInfo.deposit,
        exclusiveArea: propertyInfo.area,
        type: propertyInfo.propertyType,
      });

      return normalizeRiskResponse(response);
    } catch (error) {
      console.error('Failed to analyze legacy risk flow:', error);
      return createRiskFailureResponse('위험도 분석에 실패했습니다.');
    }
  },

  exportAnalysisPDF: async (
    analysisResult: unknown,
    fileKey?: string,
  ): Promise<{ success: boolean; downloadUrl?: string; message?: string }> => {
    try {
      const response = await postLegacyChecklistJson<{
        success?: boolean;
        downloadUrl?: string;
        message?: string;
      }>({
        actionType: 'exportAnalysisPDF',
        analysisResult,
        ...(fileKey && { fileKey }),
      });

      return {
        success: response?.success ?? false,
        downloadUrl: response?.downloadUrl,
        message: response?.message,
      };
    } catch (error) {
      console.error('Failed to export legacy analysis PDF:', error);
      return {
        success: false,
        message: '문서 분석 결과 PDF 저장 링크를 준비하지 못했습니다.',
      };
    }
  },

  sendAnalysisEmail: async (
    analysisResult: unknown,
    fileKey?: string,
  ): Promise<{ success: boolean; downloadUrl?: string; message?: string }> => {
    try {
      const response = await postLegacyChecklistJson<{
        success?: boolean;
        downloadUrl?: string;
        message?: string;
      }>({
        actionType: 'sendAnalysisEmail',
        analysisResult,
        ...(fileKey && { fileKey }),
      });

      return {
        success: response?.success ?? false,
        downloadUrl: response?.downloadUrl,
        message: response?.message,
      };
    } catch (error) {
      console.error('Failed to send legacy analysis email:', error);
      return {
        success: false,
        message: '문서 분석 결과 메일 발송 요청에 실패했습니다.',
      };
    }
  },
};
