import { Home, Plus, Minus, FileCheck, ClipboardList, ExternalLink, ChevronLeft, ChevronRight } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { nestsAPI } from '../api/nests';
import NestCreateModal from '../components/nest/NestCreateModal';
import NestDetailModal from '../components/nest/NestDetailModal';
import ConfirmModal from '../components/common/ConfirmModal';
import InlineFeedback from '../components/common/InlineFeedback';
import Navigation from '../components/common/Navigation';
import { useNest } from '../context/NestContext';
import { nestChecklistPath } from '../routes/paths';
import { WARM_THEME_COLORS, WARM_THEME_RADII, WARM_THEME_SHADOWS } from '../styles/theme';
import { PROPERTY_TYPE_LABELS } from '../types/profile';
import type { NestSummary } from '../types/profile';

const COLORS = WARM_THEME_COLORS;
const RADII = WARM_THEME_RADII;
const CARDS_PER_PAGE = 4;

type LocationState = { openCreateModal?: boolean; openDetailNestId?: string } | null;

export default function NestSelectPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { selectNest } = useNest();

  const [nests, setNests] = useState<NestSummary[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [fetchError, setFetchError] = useState(false);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<{ nestId: string; message: string } | null>(null);
  const [confirmDeleteNestId, setConfirmDeleteNestId] = useState<string | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [page, setPage] = useState(0);
  const [detailNestId, setDetailNestId] = useState<string | null>(null);

  const fetchNests = useCallback(async () => {
    setFetchError(false);
    try {
      const data = await nestsAPI.list();
      setNests(data);
      setPage(0);
    } catch {
      setFetchError(true);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchNests();
  }, [fetchNests]);

  useEffect(() => {
    if (!deleteError) return;
    const timer = setTimeout(() => setDeleteError(null), 1500);
    return () => clearTimeout(timer);
  }, [deleteError]);

  // location state로 모달 자동 오픈
  useEffect(() => {
    const state = location.state as LocationState;
    if (state?.openCreateModal) {
      setIsCreateOpen(true);
    }
    if (state?.openDetailNestId) {
      setDetailNestId(state.openDetailNestId);
    }
    if (state?.openCreateModal || state?.openDetailNestId) {
      window.history.replaceState({}, '');
    }
  }, [location.state]);

  const handleCardClick = (nest: NestSummary) => {
    selectNest(nest.id);
    navigate(nestChecklistPath(nest.id));
  };

  const executeDelete = async (nestId: string) => {
    setDeleteError(null);
    setDeletingId(nestId);
    try {
      await nestsAPI.remove(nestId);
      setNests((prev) => {
        const next = prev.filter((n) => n.id !== nestId);
        setPage((p) => {
          const newMaxPage = Math.max(0, Math.ceil(next.length / CARDS_PER_PAGE) - 1);
          return Math.min(p, newMaxPage);
        });
        return next;
      });
      setConfirmDeleteNestId(null);
    } catch {
      setDeleteError({ nestId, message: '둥지 삭제에 실패했어요. 잠시 후 다시 시도해 주세요.' });
      setConfirmDeleteNestId(null);
    } finally {
      setDeletingId(null);
    }
  };

  const handleCreated = (nest: NestSummary) => {
    setNests((prev) => {
      const next = [...prev, nest];
      setPage(Math.floor((next.length - 1) / CARDS_PER_PAGE));
      return next;
    });
    setIsCreateOpen(false);
  };

  const issuanceBadge = (nest: NestSummary) => {
    const badges: string[] = [];
    if (nest.latest_registry_status === 'SUCCESS') badges.push('등기');
    if (nest.latest_ledger_status === 'SUCCESS') badges.push('대장');
    return badges;
  };

  if (isLoading) {
    return (
      <div style={{ minHeight: '100vh', background: `linear-gradient(180deg, ${COLORS.bg} 0%, ${COLORS.cardSoft} 100%)` }}>
        <Navigation />
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '60vh' }}>
          <p style={{ color: COLORS.textSub, fontSize: '16px' }}>둥지 목록을 불러오는 중...</p>
        </div>
      </div>
    );
  }

  return (
    <div style={{ height: '100vh', overflow: 'hidden', background: `linear-gradient(180deg, ${COLORS.bg} 0%, ${COLORS.cardSoft} 100%)` }}>
      <Navigation />

      <main
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: nests.length === 0 ? 'center' : 'flex-start',
          height: 'calc(100vh - 64px)',
          padding: '48px 24px 40px',
        }}
      >
        <h1
          style={{
            margin: '0 0 40px',
            color: COLORS.textMain,
            fontSize: 'clamp(1.5rem, 4vw, 2rem)',
            fontWeight: 800,
            textAlign: 'center',
          }}
        >
          {fetchError ? '둥지 목록을 불러오지 못했어요' : nests.length === 0 ? '아직 등록된 둥지가 없어요' : '어느 둥지를 확인할까요?'}
        </h1>

        {fetchError ? (
          /* 에러 상태 */
          <div style={{ textAlign: 'center' }}>
            <p style={{ color: COLORS.textSub, fontSize: '14px', marginBottom: '20px' }}>
              네트워크 상태를 확인하고 다시 시도해 주세요.
            </p>
            <button
              onClick={() => void fetchNests()}
              style={{
                minHeight: '52px',
                padding: '0 28px',
                borderRadius: RADII.lg,
                border: 'none',
                backgroundColor: COLORS.primary,
                color: COLORS.white,
                fontSize: '16px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              다시 불러오기
            </button>
          </div>
        ) : nests.length === 0 ? (
          /* 빈 상태 */
          <div style={{ textAlign: 'center' }}>
            <div
              style={{
                width: '100px',
                height: '100px',
                margin: '0 auto 24px',
                borderRadius: '50%',
                backgroundColor: COLORS.mutedBg,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: COLORS.primary,
              }}
            >
              <Home size={40} />
            </div>
            <button
              onClick={() => setIsCreateOpen(true)}
              style={{
                minHeight: '52px',
                padding: '0 28px',
                borderRadius: RADII.lg,
                border: 'none',
                backgroundColor: COLORS.primary,
                color: COLORS.white,
                fontSize: '16px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              첫 둥지 등록하기
            </button>
          </div>
        ) : (
          /* 페이지네이션 카드 그리드 */
          (() => {
            const maxPage = Math.max(0, Math.ceil(nests.length / CARDS_PER_PAGE) - 1);
            const startIdx = page * CARDS_PER_PAGE;
            const visibleNests = nests.slice(startIdx, startIdx + CARDS_PER_PAGE);

            // 카드 1장 180px + gap 36px × 3 = 828px (4카드 고정 너비)
            const CARD_AREA_WIDTH = 180 * CARDS_PER_PAGE + 36 * (CARDS_PER_PAGE - 1);

            const arrowStyle = (disabled: boolean): React.CSSProperties => ({
              width: '44px',
              height: '44px',
              borderRadius: '50%',
              border: `1px solid ${COLORS.border}`,
              backgroundColor: COLORS.card,
              color: disabled ? COLORS.border : COLORS.textMain,
              cursor: disabled ? 'default' : 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
              opacity: disabled ? 0.4 : 1,
              transition: 'opacity 0.2s',
            });

            return (
              <>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '20px',
                    justifyContent: 'center',
                  }}
                >
                  {/* 왼쪽 화살표 */}
                  <button
                    onClick={() => setPage((p) => Math.max(0, p - 1))}
                    disabled={page === 0}
                    aria-label="이전 페이지"
                    style={arrowStyle(page === 0)}
                  >
                    <ChevronLeft size={20} />
                  </button>

                  {/* 카드 영역 (고정 너비) */}
                  <div
                    style={{
                      width: `${CARD_AREA_WIDTH}px`,
                      display: 'flex',
                      gap: '36px',
                      justifyContent: 'flex-start',
                      minHeight: '260px',
                      alignItems: 'flex-start',
                    }}
                  >
                    {visibleNests.map((nest) => {
                      const isHovered = hoveredId === nest.id;
                      const isDeleting = deletingId === nest.id;
                      const badges = issuanceBadge(nest);

                      return (
                        <div
                          key={nest.id}
                          style={{
                            position: 'relative',
                            width: '180px',
                            cursor: isDeleting ? 'not-allowed' : 'pointer',
                            opacity: isDeleting ? 0.5 : 1,
                          }}
                          onMouseEnter={() => setHoveredId(nest.id)}
                          onMouseLeave={() => setHoveredId(null)}
                        >
                          {/* 카드 본체 */}
                          <div
                            onClick={() => !isDeleting && handleCardClick(nest)}
                            style={{
                              position: 'relative',
                              width: '180px',
                              height: '200px',
                              borderRadius: RADII.lg,
                              backgroundColor: COLORS.card,
                              border: `1px solid ${isHovered ? COLORS.primary : COLORS.border}`,
                              boxShadow: isHovered ? WARM_THEME_SHADOWS.floating : WARM_THEME_SHADOWS.card,
                              display: 'flex',
                              flexDirection: 'column',
                              alignItems: 'center',
                              justifyContent: 'center',
                              gap: '12px',
                              transition: 'transform 0.2s, box-shadow 0.2s, border-color 0.2s',
                              transform: isHovered ? 'translateY(-6px)' : 'none',
                            }}
                          >
                            <div
                              style={{
                                width: '56px',
                                height: '56px',
                                borderRadius: '50%',
                                backgroundColor: COLORS.mutedBg,
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                color: COLORS.primary,
                              }}
                            >
                              <Home size={24} />
                            </div>
                            <span
                              style={{
                                fontSize: '13px',
                                color: COLORS.textSub,
                                textAlign: 'center',
                                padding: '0 8px',
                              }}
                            >
                              {nest.property_type ? PROPERTY_TYPE_LABELS[nest.property_type] : ''}
                            </span>

                            {/* 발급 뱃지 */}
                            {badges.length > 0 && (
                              <div
                                style={{
                                  position: 'absolute',
                                  top: '10px',
                                  right: '10px',
                                  display: 'flex',
                                  gap: '4px',
                                  zIndex: 1,
                                }}
                              >
                                {badges.map((b) => (
                                  <span
                                    key={b}
                                    style={{
                                      fontSize: '10px',
                                      fontWeight: 700,
                                      padding: '2px 6px',
                                      borderRadius: RADII.sm,
                                      backgroundColor: COLORS.successBg,
                                      color: COLORS.successText,
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      gap: '2px',
                                    }}
                                  >
                                    <FileCheck size={10} />
                                    {b}
                                  </span>
                                ))}
                              </div>
                            )}

                            {/* 호버 오버레이 (카드 본체 내부) */}
                            {isHovered && !isDeleting && (
                              <div
                                style={{
                                  position: 'absolute',
                                  inset: '-1px',
                                  borderRadius: RADII.lg,
                                  backgroundColor: 'rgba(0, 0, 0, 0.35)',
                                  display: 'flex',
                                  flexDirection: 'column',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  gap: '10px',
                                  zIndex: 3,
                                }}
                              >
                                {/* 체크리스트 (주 액션) */}
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleCardClick(nest);
                                  }}
                                  style={{
                                    border: 'none',
                                    borderRadius: RADII.pill,
                                    backgroundColor: COLORS.primary,
                                    color: COLORS.white,
                                    padding: '8px 20px',
                                    fontSize: '13px',
                                    fontWeight: 700,
                                    cursor: 'pointer',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '6px',
                                    whiteSpace: 'nowrap',
                                  }}
                                >
                                  <ClipboardList size={14} />
                                  체크리스트
                                </button>

                                {/* 상세 정보 */}
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setDetailNestId(nest.id);
                                  }}
                                  style={{
                                    border: 'none',
                                    borderRadius: RADII.pill,
                                    backgroundColor: 'rgba(255, 255, 255, 0.9)',
                                    color: COLORS.textMain,
                                    padding: '8px 20px',
                                    fontSize: '13px',
                                    fontWeight: 700,
                                    cursor: 'pointer',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '6px',
                                    whiteSpace: 'nowrap',
                                  }}
                                >
                                  <ExternalLink size={14} />
                                  상세 정보
                                </button>
                              </div>
                            )}
                          </div>

                          {/* 우상단 삭제 뱃지 (카드 밖으로 삐져나옴) */}
                          {isHovered && !isDeleting && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setConfirmDeleteNestId(nest.id);
                              }}
                              aria-label="삭제"
                              style={{
                                position: 'absolute',
                                top: '-12px',
                                right: '-12px',
                                width: '30px',
                                height: '30px',
                                borderRadius: '50%',
                                border: `2px solid ${COLORS.card}`,
                                backgroundColor: '#e53e3e',
                                color: COLORS.white,
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                padding: 0,
                                zIndex: 5,
                                boxShadow: WARM_THEME_SHADOWS.floating,
                              }}
                            >
                              <Minus size={16} strokeWidth={3} />
                            </button>
                          )}

                          {/* 카드 아래 텍스트 */}
                          <div style={{ textAlign: 'center', marginTop: '10px' }}>
                            <div
                              style={{
                                fontSize: '14px',
                                fontWeight: 700,
                                color: COLORS.textMain,
                                whiteSpace: 'nowrap',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                              }}
                            >
                              {nest.name}
                            </div>
                            <div
                              style={{
                                fontSize: '12px',
                                color: COLORS.textSub,
                                marginTop: '2px',
                                wordBreak: 'keep-all',
                              }}
                            >
                              {nest.address_road}{nest.address_detail ? ` ${nest.address_detail}` : ''}
                            </div>
                          </div>

                          {deleteError?.nestId === nest.id && (
                            <div style={{ marginTop: '8px' }}>
                              <InlineFeedback kind="error" message={deleteError.message} size="sm" />
                            </div>
                          )}

                        </div>
                      );
                    })}

                  </div>

                  {/* 오른쪽 화살표 */}
                  <button
                    onClick={() => setPage((p) => Math.min(maxPage, p + 1))}
                    disabled={page === maxPage}
                    aria-label="다음 페이지"
                    style={arrowStyle(page === maxPage)}
                  >
                    <ChevronRight size={20} />
                  </button>
                </div>

                {/* 페이지 인디케이터 */}
                {maxPage > 0 && (
                  <div style={{ display: 'flex', gap: '8px', justifyContent: 'center', marginTop: '20px' }}>
                    {Array.from({ length: maxPage + 1 }, (_, i) => (
                      <div
                        key={i}
                        style={{
                          width: '8px',
                          height: '8px',
                          borderRadius: '50%',
                          backgroundColor: i === page ? COLORS.primary : COLORS.border,
                          transition: 'background-color 0.2s',
                        }}
                      />
                    ))}
                  </div>
                )}

                {/* 둥지 추가 버튼 (항상 표시) */}
                <button
                  onClick={() => setIsCreateOpen(true)}
                  style={{
                    marginTop: '24px',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '8px',
                    padding: '10px 24px',
                    borderRadius: RADII.pill,
                    border: `1.5px dashed ${COLORS.border}`,
                    backgroundColor: 'transparent',
                    color: COLORS.textSub,
                    fontSize: '14px',
                    fontWeight: 700,
                    cursor: 'pointer',
                    transition: 'border-color 0.2s, color 0.2s',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.borderColor = COLORS.primary;
                    e.currentTarget.style.color = COLORS.primary;
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.borderColor = COLORS.border;
                    e.currentTarget.style.color = COLORS.textSub;
                  }}
                >
                  <Plus size={16} />
                  둥지 추가
                </button>
              </>
            );
          })()
        )}
      </main>

      <NestCreateModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        onCreated={handleCreated}
      />

      <NestDetailModal
        isOpen={detailNestId !== null}
        nestId={detailNestId}
        onClose={() => setDetailNestId(null)}
        onDeleted={(deletedId) => {
          setNests((prev) => {
            const next = prev.filter((n) => n.id !== deletedId);
            setPage((p) => {
              const newMaxPage = Math.max(0, Math.ceil(next.length / CARDS_PER_PAGE) - 1);
              return Math.min(p, newMaxPage);
            });
            return next;
          });
        }}
        onUpdated={(updated) => {
          setNests((prev) => prev.map((n) => n.id === updated.id ? updated : n));
        }}
      />

      <ConfirmModal
        isOpen={confirmDeleteNestId !== null}
        title="둥지를 삭제할까요?"
        message="둥지를 삭제하면 발급받은 문서는 다시 다운로드할 수 없어요. 저장해두셨는지 확인한 후 삭제해 주세요."
        confirmLabel={deletingId === confirmDeleteNestId ? '삭제 중...' : '삭제하기'}
        confirmVariant="danger"
        isConfirming={deletingId === confirmDeleteNestId && confirmDeleteNestId !== null}
        onConfirm={() => {
          if (confirmDeleteNestId) void executeDelete(confirmDeleteNestId);
        }}
        onCancel={() => setConfirmDeleteNestId(null)}
      />
    </div>
  );
}
