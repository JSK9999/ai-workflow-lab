import { useState, useEffect } from "react";
import api from "../api/client";
import type { RoomAllocation, Reservation } from "../api/types";

const myStatusLabel: Record<string, string> = {
  PENDING: "신청완료 - 추첨 대기중", WON: "당첨되었습니다!", LOST: "아쉽게도 미당첨", CANCELLED: "취소됨",
};
const myStatusIcon: Record<string, string> = {
  PENDING: "⏳", WON: "🎉", LOST: "😢", CANCELLED: "❌",
};
const myStatusStyle: Record<string, string> = {
  PENDING: "bg-amber-50 border-amber-200 text-amber-800",
  WON: "bg-emerald-50 border-emerald-200 text-emerald-800",
  LOST: "bg-gray-50 border-gray-200 text-gray-500",
  CANCELLED: "bg-red-50 border-red-200 text-red-600",
};

function fmtDate(d: string) {
  const dt = new Date(d);
  const w = ["일","월","화","수","목","금","토"][dt.getDay()];
  return `${dt.getMonth()+1}.${dt.getDate()}(${w})`;
}
function fmtDateFull(d: string) { return d.slice(0,10).replace(/-/g,"."); }
function fmtPrice(n: number) { return n.toLocaleString("ko-KR"); }
function calcNights(a: string, b: string) {
  return Math.max(1, Math.round((new Date(b).getTime()-new Date(a).getTime())/86400000));
}

export default function CalendarPage() {
  const now = new Date();
  const nextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1);
  const [year, setYear] = useState(nextMonth.getFullYear());
  const [month, setMonth] = useState(nextMonth.getMonth()+1);
  const [allocations, setAllocations] = useState<RoomAllocation[]>([]);
  const [myReservations, setMyReservations] = useState<Reservation[]>([]);
  const [loading, setLoading] = useState(false);
  const [applyId, setApplyId] = useState<string|null>(null);
  const [secondChoice, setSecondChoice] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState("");
  const [expandedCard, setExpandedCard] = useState<string|null>(null);

  const monthStr = `${year}-${String(month).padStart(2,"0")}`;

  const loadData = () => {
    setLoading(true);
    Promise.all([api.get(`/allocations?month=${monthStr}`), api.get("/reservations/my")])
      .then(([a,r]) => { setAllocations(a.data); setMyReservations(r.data); })
      .catch(() => {}).finally(() => setLoading(false));
  };
  useEffect(() => { loadData(); }, [monthStr]);

  const getMyRes = (id: string) => myReservations.find(r => r.allocationId===id && r.status!=="CANCELLED");
  const prev = () => { if(month===1){setYear(year-1);setMonth(12);} else setMonth(month-1); };
  const next = () => { if(month===12){setYear(year+1);setMonth(1);} else setMonth(month+1); };
  const showToast = (m: string) => { setToast(m); setTimeout(()=>setToast(""),3000); };
  const others = (ex: string) => allocations.filter(a => a.status==="AVAILABLE" && a.id!==ex);

  const handleApply = async (id: string) => {
    setSubmitting(true);
    try {
      await api.post("/reservations", { allocationId:id, ...(secondChoice?{secondChoiceId:secondChoice}:{}) });
      setApplyId(null); setSecondChoice(""); showToast("예약 신청이 완료되었습니다!"); loadData();
    } catch(e:any) { alert(e.response?.data?.error||"예약 신청에 실패했습니다."); }
    finally { setSubmitting(false); }
  };
  const handleCancel = async (id: string) => {
    if(!window.confirm("예약 신청을 취소하시겠습니까?")) return;
    try { await api.delete(`/reservations/${id}`); showToast("예약이 취소되었습니다."); loadData(); }
    catch(e:any) { alert(e.response?.data?.error||"취소 실패"); }
  };

  const avail = allocations.filter(a=>a.status==="AVAILABLE").length;

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-900 to-slate-800">
      {toast && (
        <div className="fixed top-6 left-1/2 -translate-x-1/2 bg-emerald-500 text-white px-8 py-3 rounded-full shadow-2xl z-50 text-sm font-medium backdrop-blur-sm">
          {toast}
        </div>
      )}

      {/* Hero */}
      <div className="relative overflow-hidden">
        <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=1920&q=80')] bg-cover bg-center opacity-30" />
        <div className="absolute inset-0 bg-gradient-to-b from-slate-900/80 to-slate-900/95" />
        <div className="relative max-w-7xl mx-auto px-6 pt-12 pb-16">
          <div className="flex items-start justify-between">
            <div>
              <div className="inline-flex items-center gap-2 bg-white/10 backdrop-blur-sm rounded-full px-4 py-1.5 text-xs text-white/80 font-medium mb-4 border border-white/10">
                <span className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse" />
                {avail > 0 ? `${avail}건 예약 가능` : "예약 마감"}
              </div>
              <h1 className="text-4xl md:text-5xl font-black text-white tracking-tight leading-tight">
                {year}년 {month}월<br />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-sky-400 to-blue-500">리조트 이용 안내</span>
              </h1>
              <p className="text-white/50 mt-3 text-sm max-w-md leading-relaxed">
                투숙 확인 후 다음 달 10일에 월급통장으로 숙박지원금 입금 (1박당 10만원)
              </p>
            </div>

            {/* 월 네비 */}
            <div className="flex items-center bg-white/5 backdrop-blur-md rounded-2xl p-1 border border-white/10">
              <button onClick={prev} className="w-10 h-10 rounded-xl hover:bg-white/10 flex items-center justify-center text-white/60 hover:text-white transition">&larr;</button>
              <span className="px-5 text-white font-bold tabular-nums">{year}.{String(month).padStart(2,"0")}</span>
              <button onClick={next} className="w-10 h-10 rounded-xl hover:bg-white/10 flex items-center justify-center text-white/60 hover:text-white transition">&rarr;</button>
            </div>
          </div>

          {/* 공휴일 안내 */}
          {month === 5 && (
            <div className="mt-6 flex gap-3">
              <span className="inline-flex items-center gap-1.5 bg-rose-500/20 text-rose-300 text-xs font-medium px-3 py-1.5 rounded-full border border-rose-500/20">
                5.5(화) 어린이날
              </span>
              <span className="inline-flex items-center gap-1.5 bg-rose-500/20 text-rose-300 text-xs font-medium px-3 py-1.5 rounded-full border border-rose-500/20">
                5.25(월) 석가탄신일
              </span>
            </div>
          )}
        </div>
      </div>

      {/* 카드 리스트 */}
      <div className="max-w-7xl mx-auto px-6 -mt-4 pb-16">
        {loading ? (
          <div className="flex justify-center py-20"><div className="w-8 h-8 border-4 border-sky-300 border-t-transparent rounded-full animate-spin" /></div>
        ) : allocations.length === 0 ? (
          <div className="text-center py-20 bg-white/5 rounded-3xl backdrop-blur-sm border border-white/10">
            <div className="text-6xl mb-4">🏖️</div>
            <p className="text-xl text-white/40 font-medium">이번 달 배정된 객실이 없습니다</p>
          </div>
        ) : (
          <div className="space-y-4">
            {allocations.map(a => {
              const myRes = getMyRes(a.id);
              const nights = calcNights(a.checkInDate, a.checkOutDate);
              const isAvail = a.status==="AVAILABLE" && !myRes;
              const isExpanded = expandedCard === a.id;

              return (
                <div key={a.id}
                  className="bg-white rounded-2xl overflow-hidden shadow-xl shadow-black/5 hover:shadow-2xl transition-all duration-300 border border-gray-100">
                  <div className="flex flex-col md:flex-row">
                    {/* 이미지 */}
                    <div className="relative w-full md:w-72 h-56 md:h-auto flex-shrink-0 overflow-hidden cursor-pointer"
                      onClick={() => setExpandedCard(isExpanded ? null : a.id)}>
                      {a.resort?.imageUrl ? (
                        <img src={a.resort.imageUrl} alt={a.resort?.name}
                          className="w-full h-full object-cover hover:scale-105 transition-transform duration-700" />
                      ) : (
                        <div className="w-full h-full bg-gradient-to-br from-sky-400 to-indigo-600 flex items-center justify-center">
                          <span className="text-5xl">🏨</span>
                        </div>
                      )}
                      {a.status !== "AVAILABLE" && (
                        <div className="absolute inset-0 bg-black/40 flex items-center justify-center backdrop-blur-[2px]">
                          <span className="bg-white text-gray-700 text-sm font-bold px-5 py-2 rounded-full shadow-lg">예약 마감</span>
                        </div>
                      )}
                      {a.resort?.location && (
                        <div className="absolute bottom-3 left-3 bg-black/60 backdrop-blur-sm text-white text-xs px-3 py-1.5 rounded-full">
                          📍 {a.resort.location}
                        </div>
                      )}
                    </div>

                    {/* 정보 */}
                    <div className="flex-1 p-6 flex flex-col">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <h3 className="font-extrabold text-xl text-gray-900">{a.resort?.name}</h3>
                            {a.status === "AVAILABLE" && (
                              <span className="bg-emerald-500 text-white text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase tracking-wide">Open</span>
                            )}
                          </div>
                          {a.resort?.description && (
                            <p className="text-gray-400 text-sm">{a.resort.description}</p>
                          )}
                        </div>

                        {/* 가격 */}
                        <div className="text-right shrink-0">
                          <p className="text-xs text-gray-400">{nights}박 총액</p>
                          <p className="text-2xl font-black text-gray-900">{fmtPrice(a.pricePerNight * nights)}<span className="text-sm font-normal text-gray-400">원</span></p>
                          <p className="text-xs text-gray-400 mt-0.5">1박 {fmtPrice(a.pricePerNight)}원</p>
                        </div>
                      </div>

                      {/* 상세 */}
                      <div className="mt-4 flex flex-wrap gap-3">
                        <span className="inline-flex items-center gap-1.5 bg-gray-50 text-gray-600 text-sm px-3.5 py-1.5 rounded-lg">
                          📅 {fmtDate(a.checkInDate)} ~ {fmtDate(a.checkOutDate)}
                          <span className="bg-gray-200 text-gray-600 text-xs px-1.5 py-0.5 rounded font-bold ml-1">{nights}박{nights+1}일</span>
                        </span>
                        <span className="inline-flex items-center gap-1.5 bg-gray-50 text-gray-600 text-sm px-3.5 py-1.5 rounded-lg">
                          🛏️ {a.roomType}
                        </span>
                      </div>

                      {/* 명소 (펼쳐졌을 때) */}
                      {isExpanded && a.resort?.attractions && (
                        <div className="mt-4 bg-sky-50 rounded-xl p-4 border border-sky-100">
                          <div className="flex items-start justify-between mb-2">
                            <p className="text-xs font-bold text-sky-700 uppercase tracking-wide">주변 명소</p>
                            <button onClick={() => setExpandedCard(null)}
                              className="text-xs text-sky-500 hover:text-sky-700 underline font-medium">접기</button>
                          </div>
                          <p className="text-sm text-sky-900 font-medium mb-3">{a.resort.attractions}</p>
                          {a.resort.attractionImage && (
                            <div className="flex gap-2 overflow-x-auto">
                              {a.resort.attractionImage.split(",").map((url, i) => url.trim() && (
                                <img key={i} src={url.trim()} alt={`명소 ${i+1}`}
                                  className="w-36 h-24 object-cover rounded-lg shrink-0" />
                              ))}
                            </div>
                          )}
                        </div>
                      )}

                      {/* 하단 액션 */}
                      <div className="mt-auto pt-4 flex items-center justify-between gap-4">
                        {/* 명소 토글 */}
                        {a.resort?.attractions && !isExpanded && (
                          <button onClick={() => setExpandedCard(a.id)}
                            className="text-xs text-sky-500 hover:text-sky-700 font-medium transition">
                            📍 주변 명소 보기
                          </button>
                        )}
                        {!a.resort?.attractions && <div />}
                        {isExpanded && <div />}

                        {/* 신청 버튼 */}
                        {isAvail && applyId !== a.id && (
                          <button onClick={() => setApplyId(a.id)}
                            className="bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 active:scale-[0.98] text-white px-8 py-3 rounded-xl text-sm font-bold transition-all shadow-md hover:shadow-lg">
                            예약 신청하기
                          </button>
                        )}

                        {a.status !== "AVAILABLE" && !myRes && (
                          <span className="text-gray-300 text-sm font-medium">마감</span>
                        )}
                      </div>

                      {/* 내 상태 */}
                      {myRes && (
                        <div className={`mt-3 p-3.5 rounded-xl border text-sm flex items-center justify-between ${myStatusStyle[myRes.status]}`}>
                          <span className="font-semibold">{myStatusIcon[myRes.status]} {myStatusLabel[myRes.status]}</span>
                          {myRes.status==="PENDING" && (
                            <button onClick={()=>handleCancel(myRes.id)} className="text-xs text-red-400 hover:text-red-600 underline font-medium">취소</button>
                          )}
                        </div>
                      )}

                      {/* 신청 폼 */}
                      {applyId === a.id && (
                        <div className="mt-3 bg-slate-50 rounded-xl p-5 border border-slate-200">
                          <p className="text-sm font-bold text-slate-700 mb-3">예약 신청</p>
                          <label className="block text-xs text-gray-500 mb-1.5 font-medium">2지망 선택 (선택사항)</label>
                          <select value={secondChoice} onChange={e=>setSecondChoice(e.target.value)}
                            className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm mb-3 focus:ring-2 focus:ring-blue-500 focus:outline-none bg-white">
                            <option value="">없음</option>
                            {others(a.id).map(o=>(
                              <option key={o.id} value={o.id}>{o.resort?.name} {fmtDateFull(o.checkInDate)}</option>
                            ))}
                          </select>
                          <div className="flex gap-2">
                            <button onClick={()=>handleApply(a.id)} disabled={submitting}
                              className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-2.5 rounded-lg text-sm font-bold transition disabled:opacity-50">
                              {submitting?"처리중...":"신청 확인"}
                            </button>
                            <button onClick={()=>{setApplyId(null);setSecondChoice("");}}
                              className="flex-1 border border-gray-200 text-gray-500 py-2.5 rounded-lg text-sm font-medium hover:bg-gray-50 transition">취소</button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
