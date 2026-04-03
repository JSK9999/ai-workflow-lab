import { Router, Request, Response } from "express";
import prisma from "../utils/db";
import auth from "../middleware/auth";
import adminGuard from "../middleware/adminGuard";
import { sendEmail } from "../utils/mailer";

const router = Router();
router.use(auth, adminGuard);

function fmtDate(d: Date) {
  const w = ["일", "월", "화", "수", "목", "금", "토"][d.getDay()];
  return `${d.getMonth() + 1}.${d.getDate()}(${w})`;
}

function fmtPrice(n: number) {
  return n.toLocaleString("ko-KR");
}

function buildHtml(year: number, month: number, allocations: any[]) {
  const rows = allocations.map((a) => {
    const checkIn = new Date(a.checkInDate);
    const checkOut = new Date(a.checkOutDate);
    const nights = Math.max(1, Math.round((checkOut.getTime() - checkIn.getTime()) / 86400000));
    const total = a.pricePerNight * nights;
    return `
      <tr>
        <td style="padding:12px;border-bottom:1px solid #eee;">
          ${a.resort?.imageUrl ? `<img src="${a.resort.imageUrl}" style="width:80px;height:60px;object-fit:cover;border-radius:8px;" />` : ""}
        </td>
        <td style="padding:12px;border-bottom:1px solid #eee;">
          <strong>${a.resort?.name}</strong><br/>
          <span style="color:#888;font-size:12px;">${a.resort?.location || ""}</span>
        </td>
        <td style="padding:12px;border-bottom:1px solid #eee;">
          ${fmtDate(checkIn)} ~ ${fmtDate(checkOut)}<br/>
          <span style="color:#888;font-size:12px;">${nights}박${nights + 1}일</span>
        </td>
        <td style="padding:12px;border-bottom:1px solid #eee;">${a.roomType}</td>
        <td style="padding:12px;border-bottom:1px solid #eee;text-align:right;">
          <strong>${fmtPrice(total)}원</strong><br/>
          <span style="color:#888;font-size:12px;">1박 ${fmtPrice(a.pricePerNight)}원</span>
        </td>
      </tr>`;
  }).join("");

  return `
    <div style="max-width:700px;margin:0 auto;font-family:-apple-system,sans-serif;">
      <div style="background:linear-gradient(135deg,#1e40af,#3b82f6);color:white;padding:30px;border-radius:16px 16px 0 0;">
        <h1 style="margin:0;font-size:24px;">${year}년 ${month}월 리조트 이용 안내</h1>
        <p style="margin:8px 0 0;opacity:0.8;">임직원 복지 리조트 숙박 예약</p>
      </div>
      <div style="background:white;padding:24px;border:1px solid #e5e7eb;border-top:none;">
        <p style="color:#6b7280;font-size:14px;line-height:1.6;">
          안녕하세요. ${month}월 법인 리조트 이용 가능 스케줄을 안내드립니다.<br/>
          아래 일정 확인 후 예약 시스템에서 신청해 주세요.
        </p>
        <p style="background:#eff6ff;padding:12px 16px;border-radius:8px;color:#1e40af;font-size:13px;margin:16px 0;">
          * 투숙 확인 후 다음 달 10일에 월급통장으로 숙박지원금 입금 (1박당 10만원)
        </p>
        <table style="width:100%;border-collapse:collapse;font-size:13px;margin-top:16px;">
          <thead>
            <tr style="background:#f9fafb;">
              <th style="padding:10px;text-align:left;color:#6b7280;"></th>
              <th style="padding:10px;text-align:left;color:#6b7280;">리조트</th>
              <th style="padding:10px;text-align:left;color:#6b7280;">일정</th>
              <th style="padding:10px;text-align:left;color:#6b7280;">객실</th>
              <th style="padding:10px;text-align:right;color:#6b7280;">금액</th>
            </tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>
        <div style="margin-top:24px;text-align:center;">
          <a href="http://localhost:5173" style="display:inline-block;background:#2563eb;color:white;padding:12px 32px;border-radius:8px;text-decoration:none;font-weight:bold;font-size:14px;">
            예약 시스템 바로가기
          </a>
        </div>
      </div>
      <div style="padding:16px;text-align:center;color:#9ca3af;font-size:11px;border-radius:0 0 16px 16px;background:#f9fafb;border:1px solid #e5e7eb;border-top:none;">
        운영관리팀 | 법인리조트 예약 관리 시스템
      </div>
    </div>`;
}

// 미리보기
router.get("/preview", async (req: Request, res: Response) => {
  const year = Number(req.query.year);
  const month = Number(req.query.month);
  if (!year || !month) { res.status(400).json({ error: "year, month required" }); return; }

  const start = new Date(year, month - 1, 1);
  const end = new Date(year, month, 1);
  const allocations = await prisma.roomAllocation.findMany({
    where: { checkInDate: { gte: start, lt: end } },
    include: { resort: true },
    orderBy: { checkInDate: "asc" },
  });

  const html = buildHtml(year, month, allocations);
  res.json({ html, allocationCount: allocations.length });
});

// 발송
router.post("/send", async (req: Request, res: Response) => {
  const { year, month } = req.body ?? {};
  if (!year || !month) { res.status(400).json({ error: "year, month required" }); return; }

  const start = new Date(year, month - 1, 1);
  const end = new Date(year, month, 1);
  const allocations = await prisma.roomAllocation.findMany({
    where: { checkInDate: { gte: start, lt: end } },
    include: { resort: true },
    orderBy: { checkInDate: "asc" },
  });

  const html = buildHtml(year, month, allocations);

  // 지금은 테스트: SMTP 계정(본인)에게만 보냄. 나중에 전 직원으로 변경
  const adminEmail = process.env.SMTP_USER || req.employee!.email;
  const subject = `[리조트 예약] ${year}년 ${month}월 이용 안내`;
  const sent = await sendEmail(adminEmail, subject, html);

  if (!sent) { res.status(500).json({ error: "메일 발송 실패" }); return; }
  res.json({ sent: true, to: adminEmail });
});

export default router;
