import axios from 'axios';
import {
  Download,
  Pencil,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';

import { nestAddressAPI } from '../../api/nestAddress';
import { nestsAPI } from '../../api/nests';
import ConfirmModal from '../common/ConfirmModal';
import { useNest } from '../../context/NestContext';
import { WARM_THEME_COLORS, WARM_THEME_RADII } from '../../styles/theme';

import { CONTRACT_TYPE_LABELS, PROPERTY_TYPE_LABELS } from '../../types/profile';
import { formatManwonToKorean } from '../../utils/currency';
import type { NestSummary } from '../../types/profile';
import InlineFeedback from '../common/InlineFeedback';
import AreaPickerModal from './AreaPickerModal';

const parseExclusiveAreaInput = (value: string) => {
  const trimmed = value.trim();
  if (!trimmed) return null;
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
};

type EditForm = { name: string; memo: string };
type Feedback = {
  kind: 'success' | 'error' | 'info';
  message: string;
  target?: 'manualArea';
} | null;

const COLORS = WARM_THEME_COLORS;
const RADII = WARM_THEME_RADII;

const formatDate = (value: string | null | undefined) => {
  if (!value) return '-';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return new Intl.DateTimeFormat('ko-KR', { year: 'numeric', month: 'long', day: 'numeric' }).format(parsed);
};

const formatApiError = (error: unknown) => {
  if (axios.isAxiosError(error)) {
    const message = error.response?.data?.message;
    if (typeof message === 'string' && message.trim()) return message;
    const status = error.response?.status;
    if (status === 404) return '둥지를 찾을 수 없어요.';
    if (status === 403) return '이 둥지에 대한 권한이 없어요.';
    if (status && status >= 500) return '서버에서 문제가 생겼어요. 잠시 후 다시 시도해 주세요.';
  }
  if (error instanceof Error && error.message.trim()) return error.message;
  return '알 수 없는 오류가 발생했어요.';
};

const fieldStyle: React.CSSProperties = {
  padding: '12px 14px',
  borderRadius: RADII.md,
  backgroundColor: COLORS.cardSoft,
  color: COLORS.textMain,
  fontSize: '14px',
  lineHeight: 1.5,
};

const labelStyle: React.CSSProperties = {
  display: 'block',
  marginBottom: '6px',
  color: COLORS.textSub,
  fontSize: '12px',
  fontWeight: 700,
};

const inputStyle: React.CSSProperties = {
  width: '100%',
  minHeight: '44px',
  borderRadius: RADII.md,
  border: `1px solid ${COLORS.border}`,
  backgroundColor: COLORS.card,
  padding: '0 14px',
  color: COLORS.textMain,
  fontSize: '14px',
  boxSizing: 'border-box',
};

function DocumentArchiveItem({
  label,
  hasFile,
  fileUrl,
  nestId,
  actionParam,
  onIssuanceRequest,
  onClose,
}: {
  label: string;
  hasFile: boolean | undefined;
  fileUrl: string | null | undefined;
  nestId: string;
  actionParam: string;
  onIssuanceRequest?: () => void;
  onClose?: () => void;
}) {
  if (hasFile && fileUrl) {
    return (
      <a
        href={fileUrl}
        target="_blank"
        rel="noopener noreferrer"
        style={{
          flex: 1,
          minHeight: '44px',
          padding: '0 16px',
          borderRadius: RADII.md,
          border: 'none',
          backgroundColor: COLORS.success,
          color: COLORS.white,
          fontSize: '13px',
          fontWeight: 700,
          cursor: 'pointer',
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '6px',
          textDecoration: 'none',
        }}
      >
        <Download size={14} />
        {label} 다운로드
      </a>
    );
  }

  return (
    <div
      style={{
        flex: 1,
        padding: '10px 16px',
        borderRadius: RADII.md,
        border: `1px dashed ${COLORS.border}`,
        backgroundColor: COLORS.cardSoft,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '4px',
      }}
    >
      <span style={{ color: COLORS.textSub, fontSize: '13px' }}>{label} 미발급</span>
      {onIssuanceRequest ? (
        <button
          onClick={onIssuanceRequest}
          style={{ background: 'none', border: 'none', padding: 0, color: '#8C0707', fontSize: '11px', fontWeight: 700, cursor: 'pointer' }}
        >
          발급하러 가기 →
        </button>
      ) : (
        <Link
          to={`/nests/${nestId}/checklist?action=${actionParam}`}
          onClick={onClose}
          style={{ color: '#8C0707', fontSize: '11px', fontWeight: 700, textDecoration: 'none' }}
        >
          발급하러 가기 →
        </Link>
      )}
    </div>
  );
}

type NestDetailModalProps = {
  isOpen: boolean;
  nestId: string | null;
  onClose: () => void;
  onDeleted?: (nestId: string) => void;
  onUpdated?: (nest: NestSummary) => void;
  onIssuanceRequest?: (docType: 'registry' | 'ledger') => void;
};

export default function NestDetailModal({ isOpen, nestId, onClose, onDeleted, onUpdated, onIssuanceRequest }: NestDetailModalProps) {
  const { selectedNestId, selectNest } = useNest();

  const [nest, setNest] = useState<NestSummary | null>(null);
  const [loading, setLoading] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState<EditForm>({ name: '', memo: '' });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [statusMessage, setStatusMessage] = useState('');
  const [editNameError, setEditNameError] = useState('');
  const [areaFeedback, setAreaFeedback] = useState<Feedback>(null);
  const [isResolvingArea, setIsResolvingArea] = useState(false);
  const [showAreaPicker, setShowAreaPicker] = useState(false);
  const [areaCandidates, setAreaCandidates] = useState<string[]>([]);
  const [isManualAreaMode, setIsManualAreaMode] = useState(false);
  const [manualAreaInput, setManualAreaInput] = useState('');

  useEffect(() => {
    if (!isOpen || !nestId) {
      setNest(null);
      setIsEditing(false);
      setErrorMessage('');
      setStatusMessage('');
      setEditNameError('');
      setAreaFeedback(null);
      setShowDeleteConfirm(false);
      setShowAreaPicker(false);
      setAreaCandidates([]);
      setIsManualAreaMode(false);
      setManualAreaInput('');
      return;
    }
    let cancelled = false;
    setLoading(true);
    setErrorMessage('');
    setStatusMessage('');
    setEditNameError('');
    setAreaFeedback(null);
    setIsManualAreaMode(false);
    setManualAreaInput('');
    nestsAPI.get(nestId).then((data) => {
      if (cancelled) return;
      setNest(data);
    }).catch((err) => {
      if (!cancelled) setErrorMessage(formatApiError(err));
    }).finally(() => {
      if (!cancelled) setLoading(false);
    });
    return () => { cancelled = true; };
  }, [isOpen, nestId]);

  if (!isOpen || !nestId) return null;

  const startEditing = () => {
    if (!nest) return;
    setEditForm({ name: nest.name, memo: nest.memo ?? '' });
    setErrorMessage('');
    setStatusMessage('');
    setEditNameError('');
    setAreaFeedback(null);
    setIsEditing(true);
  };

  const cancelEditing = () => {
    setIsEditing(false);
    setErrorMessage('');
    setEditNameError('');
  };

  const handleEditSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!nest) return;
    setErrorMessage('');
    setEditNameError('');
    if (!editForm.name.trim()) { setEditNameError('둥지 이름을 입력해 주세요.'); return; }
    setIsSubmitting(true);
    try {
      const updated = await nestsAPI.update(nestId!, {
        name: editForm.name.trim(),
        memo: editForm.memo.trim() || null,
      });
      setNest(updated);
      setIsEditing(false);
      setStatusMessage('둥지 정보를 수정했어요.');
      onUpdated?.(updated);
    } catch (err) {
      setErrorMessage(formatApiError(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  const refetchNest = async () => {
    if (!nestId) return;
    const updated = await nestsAPI.get(nestId);
    setNest(updated);
    onUpdated?.(updated);
  };

  const runResolveArea = async (selectedDong?: string) => {
    if (!nestId) return;
    setIsResolvingArea(true);
    setErrorMessage('');
    setStatusMessage('');
    setAreaFeedback(null);
    try {
      const result = await nestAddressAPI.resolveArea(nestId, { selectedDong });
      if (result.exclusive_area != null) {
        setShowAreaPicker(false);
        setAreaCandidates([]);
        setIsManualAreaMode(false);
        await refetchNest();
        setAreaFeedback({ kind: 'success', message: '전용면적을 확인했어요.' });
      } else if (result.dong_candidates.length > 0) {
        setAreaCandidates(result.dong_candidates);
        setShowAreaPicker(true);
      } else {
        setAreaCandidates([]);
        setShowAreaPicker(false);
        setIsManualAreaMode(true);
        setAreaFeedback({ kind: 'info', message: '자동으로 확인할 수 없어요. 전용면적을 직접 입력해 주세요.' });
      }
    } catch (err) {
      setAreaFeedback({ kind: 'error', message: formatApiError(err) });
    } finally {
      setIsResolvingArea(false);
    }
  };

  const handleAreaPickerCancel = () => {
    setShowAreaPicker(false);
    setIsManualAreaMode(true);
    setErrorMessage('');
    setStatusMessage('');
    setAreaFeedback({ kind: 'info', message: '동 선택을 취소했어요. 전용면적을 직접 입력해 주세요.' });
  };

  const handleManualAreaSave = async () => {
    if (!nestId) return;
    setErrorMessage('');
    setStatusMessage('');
    const parsed = parseExclusiveAreaInput(manualAreaInput);
    if (parsed == null) {
      setAreaFeedback({ kind: 'error', message: '전용면적은 0 보다 큰 숫자여야 해요.', target: 'manualArea' });
      return;
    }
    setIsResolvingArea(true);
    setAreaFeedback(null);
    try {
      const updated = await nestsAPI.update(nestId, { exclusive_area: parsed });
      setNest(updated);
      onUpdated?.(updated);
      setIsManualAreaMode(false);
      setManualAreaInput('');
      setAreaFeedback({ kind: 'success', message: '전용면적을 저장했어요.' });
    } catch (err) {
      setAreaFeedback({ kind: 'error', message: formatApiError(err) });
    } finally {
      setIsResolvingArea(false);
    }
  };

  const handleDelete = async () => {
    setIsSubmitting(true);
    setShowDeleteConfirm(false);
    try {
      await nestsAPI.remove(nestId!);
      if (selectedNestId === nestId) selectNest(null);
      onDeleted?.(nestId!);
      onClose();
    } catch (err) {
      setErrorMessage(formatApiError(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  const propertyTypeLabel = nest?.property_type ? PROPERTY_TYPE_LABELS[nest.property_type] : '미설정';
  const contractTypeLabel = nest ? CONTRACT_TYPE_LABELS[nest.contract_type] : '';

  return (
    <>
      <div
        style={{
          position: 'fixed',
          inset: 0,
          backgroundColor: 'rgba(0,0,0,0.5)',
          zIndex: 1000,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '24px',
          overflow: 'auto',
        }}
      >
        <div
          style={{
            backgroundColor: COLORS.card,
            borderRadius: '24px',
            maxWidth: '520px',
            width: '100%',
            maxHeight: '90vh',
            overflow: 'auto',
            padding: '32px 28px',
            boxShadow: '0 24px 56px rgba(0,0,0,0.28)',
            position: 'relative',
          }}
          onClick={(e) => e.stopPropagation()}
        >
          {/* 우상단 버튼 */}
          <div style={{ position: 'absolute', top: '16px', right: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <button
              type="button"
              onClick={() => setShowDeleteConfirm(true)}
              disabled={isSubmitting}
              style={{
                border: 'none',
                background: 'transparent',
                cursor: isSubmitting ? 'not-allowed' : 'pointer',
                color: '#e53e3e',
                padding: '4px',
                display: 'flex',
                alignItems: 'center',
                gap: '4px',
                fontSize: '12px',
                fontWeight: 700,
              }}
            >
              <Trash2 size={14} />
              삭제
            </button>
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              style={{
                border: 'none',
                background: 'transparent',
                cursor: isSubmitting ? 'not-allowed' : 'pointer',
                color: COLORS.textSub,
                padding: '4px',
              }}
            >
              <X size={20} />
            </button>
          </div>

          {loading && (
            <div style={{ textAlign: 'center', padding: '40px 0' }}>
              <p style={{ color: COLORS.textSub, fontSize: '14px' }}>불러오는 중...</p>
            </div>
          )}

          {!loading && errorMessage && !nest && (
            <div style={{ padding: '40px 0' }}>
              <InlineFeedback kind="error" message={errorMessage} size="md" />
            </div>
          )}

          {!loading && nest && (
            <>
              {/* 헤더 */}
              <div style={{ marginBottom: '20px', paddingRight: '80px' }}>
                <h2 style={{ margin: '0 0 4px', color: COLORS.textMain, fontSize: '20px', fontWeight: 800 }}>
                  {nest.name}
                </h2>
                <p style={{ margin: '0 0 8px', color: COLORS.textSub, fontSize: '13px', lineHeight: 1.5 }}>
                  {nest.address_road}{nest.address_detail ? ` ${nest.address_detail}` : ''}
                </p>
                {/* 보증금 / 월세 */}
                <p style={{ margin: 0, color: COLORS.textMain, fontSize: '14px', fontWeight: 700 }}>
                  보증금 {formatManwonToKorean(nest.deposit / 10000) || '-'}
                  <span style={{ color: COLORS.border, margin: '0 8px' }}>|</span>
                  월세 {formatManwonToKorean(nest.rent / 10000) || '-'}
                </p>
              </div>

              {/* 둥지 정보 */}
              <div style={{ marginBottom: '20px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                  <h3 style={{ margin: 0, color: COLORS.textMain, fontSize: '15px', fontWeight: 800 }}>둥지 정보</h3>
                  {!isEditing && (
                    <button
                      onClick={startEditing}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '4px',
                        border: 'none',
                        background: 'transparent',
                        color: COLORS.primary,
                        fontSize: '13px',
                        fontWeight: 700,
                        cursor: 'pointer',
                        padding: '2px 6px',
                      }}
                    >
                      <Pencil size={12} />
                      수정
                    </button>
                  )}
                </div>

                {isEditing ? (
                  <form onSubmit={handleEditSubmit} style={{ display: 'grid', gap: '12px' }}>
                    <p style={{ margin: 0, color: COLORS.errorText, fontSize: '11px', lineHeight: 1.5 }}>
                      둥지 이름과 메모만 수정할 수 있어요. 다른 항목을 변경하려면 둥지를 새로 등록해 주세요.
                    </p>
                    <div>
                      <label style={labelStyle}>둥지 이름</label>
                      <input
                        value={editForm.name}
                        onChange={(e) => {
                          setEditForm((f) => ({ ...f, name: e.target.value }));
                          setEditNameError('');
                        }}
                        style={{ ...inputStyle, borderColor: editNameError ? COLORS.error : COLORS.border }}
                      />
                      {editNameError && (
                        <div style={{ marginTop: '8px' }}>
                          <InlineFeedback kind="error" message={editNameError} size="sm" />
                        </div>
                      )}
                    </div>
                    <div>
                      <label style={labelStyle}>메모</label>
                      <textarea
                        value={editForm.memo}
                        onChange={(e) => setEditForm((f) => ({ ...f, memo: e.target.value }))}
                        rows={2}
                        style={{ width: '100%', borderRadius: RADII.md, border: `1px solid ${COLORS.border}`, backgroundColor: COLORS.card, padding: '12px 14px', color: COLORS.textMain, fontSize: '14px', lineHeight: 1.5, boxSizing: 'border-box', resize: 'vertical' }}
                      />
                    </div>
                    {errorMessage && (
                      <InlineFeedback kind="error" message={errorMessage} size="sm" />
                    )}
                    <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                      <button type="button" onClick={cancelEditing} disabled={isSubmitting}
                        style={{ minHeight: '38px', padding: '0 14px', borderRadius: RADII.md, border: `1px solid ${COLORS.border}`, backgroundColor: COLORS.card, color: COLORS.textMain, fontSize: '13px', fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <X size={12} /> 취소
                      </button>
                      <button type="submit" disabled={isSubmitting}
                        style={{ minHeight: '38px', padding: '0 14px', borderRadius: RADII.md, border: 'none', backgroundColor: COLORS.primary, color: COLORS.white, fontSize: '13px', fontWeight: 700, cursor: isSubmitting ? 'not-allowed' : 'pointer', opacity: isSubmitting ? 0.7 : 1, display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <Save size={12} /> {isSubmitting ? '저장 중...' : '저장'}
                      </button>
                    </div>
                  </form>
                ) : (
                  <div style={{ display: 'grid', gap: '10px' }}>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                      <div>
                        <div style={labelStyle}>건물 유형</div>
                        <div style={fieldStyle}>{propertyTypeLabel}</div>
                      </div>
                      <div>
                        <div style={labelStyle}>계약 유형</div>
                        <div style={fieldStyle}>{contractTypeLabel}</div>
                      </div>
                    </div>
                    <div>
                      <div style={labelStyle}>전용면적</div>
                      {nest.exclusive_area != null ? (
                        <div style={fieldStyle}>{nest.exclusive_area}㎡</div>
                      ) : isManualAreaMode ? (
                        <div style={{ display: 'flex', gap: '6px' }}>
                          <input
                            inputMode="decimal"
                            value={manualAreaInput}
                            onChange={(e) => {
                              setManualAreaInput(e.target.value);
                              setAreaFeedback(null);
                            }}
                            placeholder="예: 59.85"
                            style={{
                              ...inputStyle,
                              minHeight: '38px',
                              flex: 1,
                              borderColor: areaFeedback?.kind === 'error' && areaFeedback.target === 'manualArea'
                                ? COLORS.error
                                : COLORS.border,
                            }}
                          />
                          <button
                            type="button"
                            onClick={handleManualAreaSave}
                            disabled={isResolvingArea}
                            style={{ minHeight: '38px', padding: '0 14px', borderRadius: RADII.md, border: 'none', backgroundColor: COLORS.primary, color: COLORS.white, fontSize: '13px', fontWeight: 700, cursor: isResolvingArea ? 'not-allowed' : 'pointer', opacity: isResolvingArea ? 0.7 : 1 }}
                          >
                            {isResolvingArea ? '저장 중...' : '저장'}
                          </button>
                          <button
                            type="button"
                            onClick={() => { setIsManualAreaMode(false); setManualAreaInput(''); setErrorMessage(''); setAreaFeedback(null); }}
                            disabled={isResolvingArea}
                            style={{ minHeight: '38px', padding: '0 12px', borderRadius: RADII.md, border: `1px solid ${COLORS.border}`, backgroundColor: COLORS.card, color: COLORS.textMain, fontSize: '13px', fontWeight: 700, cursor: 'pointer' }}
                          >
                            취소
                          </button>
                        </div>
                      ) : (
                        <div style={{ display: 'flex', gap: '6px' }}>
                          <button
                            type="button"
                            onClick={() => runResolveArea()}
                            disabled={isResolvingArea}
                            style={{ minHeight: '38px', padding: '0 14px', borderRadius: RADII.md, border: 'none', backgroundColor: COLORS.primary, color: COLORS.white, fontSize: '13px', fontWeight: 700, cursor: isResolvingArea ? 'not-allowed' : 'pointer', opacity: isResolvingArea ? 0.7 : 1 }}
                          >
                            {isResolvingArea ? '확인 중...' : '전용면적 확인하기'}
                          </button>
                          <button
                            type="button"
                            onClick={() => { setIsManualAreaMode(true); setErrorMessage(''); setStatusMessage(''); setAreaFeedback(null); }}
                            disabled={isResolvingArea}
                            style={{ minHeight: '38px', padding: '0 12px', borderRadius: RADII.md, border: `1px solid ${COLORS.border}`, backgroundColor: COLORS.card, color: COLORS.textMain, fontSize: '13px', fontWeight: 700, cursor: 'pointer' }}
                          >
                            직접 입력
                          </button>
                        </div>
                      )}
                      {areaFeedback && (
                        <div style={{ marginTop: '8px' }}>
                          <InlineFeedback kind={areaFeedback.kind} message={areaFeedback.message} size="sm" />
                        </div>
                      )}
                    </div>
                    <div>
                      <div style={labelStyle}>메모</div>
                      <div style={fieldStyle}>{nest.memo || '-'}</div>
                    </div>
                    <div>
                      <div style={labelStyle}>등록일</div>
                      <div style={fieldStyle}>{formatDate(nest.created_at)}</div>
                    </div>
                  </div>
                )}

                {statusMessage && !isEditing && (
                  <div style={{ marginTop: '10px' }}>
                    <InlineFeedback kind="success" message={statusMessage} size="sm" />
                  </div>
                )}
                {errorMessage && !isEditing && (
                  <div style={{ marginTop: '10px' }}>
                    <InlineFeedback kind="error" message={errorMessage} size="sm" />
                  </div>
                )}
              </div>

              {/* 발급 문서 */}
              <div style={{ marginBottom: '20px' }}>
                <h3 style={{ margin: '0 0 12px', color: COLORS.textMain, fontSize: '15px', fontWeight: 800 }}>발급 문서</h3>
                <div style={{ display: 'flex', gap: '10px' }}>
                  <DocumentArchiveItem
                    label="등기부등본"
                    hasFile={nest.has_registry_file}
                    fileUrl={nest.latest_registry_file_url}
                    nestId={nestId!}
                    actionParam="registryIssue"
                    onIssuanceRequest={onIssuanceRequest ? () => { onClose(); onIssuanceRequest('registry'); } : undefined}
                    onClose={onClose}
                  />
                  <DocumentArchiveItem
                    label="건축물대장"
                    hasFile={nest.has_ledger_file}
                    fileUrl={nest.latest_ledger_file_url}
                    nestId={nestId!}
                    actionParam="buildingIssue"
                    onIssuanceRequest={onIssuanceRequest ? () => { onClose(); onIssuanceRequest('ledger'); } : undefined}
                    onClose={onClose}
                  />
                </div>
              </div>

            </>
          )}
        </div>
      </div>

      <AreaPickerModal
        isOpen={showAreaPicker}
        candidates={areaCandidates}
        onSelect={(dong) => runResolveArea(dong)}
        onCancel={handleAreaPickerCancel}
        isSubmitting={isResolvingArea}
      />

      <ConfirmModal
        isOpen={showDeleteConfirm}
        title="둥지를 삭제할까요?"
        message="둥지를 삭제하면 발급받은 문서는 다시 다운로드할 수 없어요. 저장해두셨는지 확인한 후 삭제해 주세요."
        confirmLabel={isSubmitting ? '삭제 중...' : '삭제하기'}
        confirmVariant="danger"
        isConfirming={isSubmitting}
        onConfirm={() => void handleDelete()}
        onCancel={() => setShowDeleteConfirm(false)}
      />

    </>
  );
}
