import "dotenv/config";
import prisma from "../src/utils/db";

const resorts = [
  {
    name: "소노문 해운대",
    description: "해운대 해변이 한눈에 보이는 오션뷰 프리미엄 리조트",
    imageUrl: "https://images.unsplash.com/photo-1596178065887-1198b6148b2b?w=800&q=80",
    location: "부산 해운대구",
    locationUrl: "https://maps.google.com/?q=소노문해운대",
    attractions: "광안리 해수욕장, 해운대 블루라인파크",
    attractionImage: "https://images.unsplash.com/photo-1621996659490-3275b4d0d951?w=800&q=80",
  },
  {
    name: "소노캄 거제",
    description: "남해 청정 바다가 펼쳐지는 거제도 프리미엄 리조트",
    imageUrl: "https://images.unsplash.com/photo-1540541338287-41700207dee6?w=800&q=80",
    location: "경남 거제시",
    locationUrl: "https://maps.google.com/?q=소노캄거제",
    attractions: "바람의 언덕, 외도 보타니아",
    attractionImage: "https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=800&q=80",
  },
  {
    name: "소노벨 청송",
    description: "청송 자연 속 온천과 힐링을 즐기는 산림 리조트",
    imageUrl: "https://images.unsplash.com/photo-1571896349842-33c89424de2d?w=800&q=80",
    location: "경북 청송군",
    locationUrl: "https://maps.google.com/?q=소노벨청송",
    attractions: "청송 솔샘온천, 주왕산 국립공원",
    attractionImage: "https://images.unsplash.com/photo-1501785888041-af3ef285b470?w=800&q=80",
  },
  {
    name: "소노캄 델피노 고성",
    description: "설악산과 동해가 어우러진 강원도 대표 리조트",
    imageUrl: "https://images.unsplash.com/photo-1582719508461-905c673771fd?w=800&q=80",
    location: "강원 고성군",
    locationUrl: "https://maps.google.com/?q=델피노고성",
    attractions: "속초 해수욕장, 설악산 국립공원",
    attractionImage: "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=800&q=80",
  },
  {
    name: "쏠비치 양양",
    description: "동해 일출과 서핑의 성지, 양양 프리미엄 리조트",
    imageUrl: "https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?w=800&q=80",
    location: "강원 양양군",
    locationUrl: "https://maps.google.com/?q=쏠비치양양",
    attractions: "낙산사, 양양 서핑비치",
    attractionImage: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=800&q=80",
  },
  {
    name: "롯데리조트 속초",
    description: "설악산 자락의 프리미엄 호텔 & 콘도형 리조트",
    imageUrl: "https://images.unsplash.com/photo-1566073771259-6a8506099945?w=800&q=80",
    location: "강원 속초시",
    locationUrl: "https://maps.google.com/?q=롯데리조트속초",
    attractions: "속초 해수욕장, 설악산 권금성",
    attractionImage: "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=800&q=80",
  },
  {
    name: "롯데리조트 부여",
    description: "백제 역사의 숨결이 살아있는 충남 대표 리조트",
    imageUrl: "https://images.unsplash.com/photo-1551882547-ff40c63fe5fa?w=800&q=80",
    location: "충남 부여군",
    locationUrl: "https://maps.google.com/?q=롯데리조트부여",
    attractions: "궁남지, 백제문화단지",
    attractionImage: "https://images.unsplash.com/photo-1528164344705-47542687000d?w=800&q=80",
  },
  {
    name: "롯데리조트 김해",
    description: "김해 가야테마파크와 함께하는 가족형 리조트",
    imageUrl: "https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?w=800&q=80",
    location: "경남 김해시",
    locationUrl: "https://maps.google.com/?q=롯데리조트김해",
    attractions: "오륙도 해맞이공원, 가야테마파크",
    attractionImage: "https://images.unsplash.com/photo-1590523741831-ab7e8b8f9c7f?w=800&q=80",
  },
];

const allocations = [
  { resort: "소노문 해운대", checkIn: "2026-05-24", checkOut: "2026-05-26", room: "스탠다드 더블 (2인/2인)", price: 243000 },
  { resort: "소노캄 거제", checkIn: "2026-05-08", checkOut: "2026-05-10", room: "스위트 파노라마 침대/취사 (5인/8인)", price: 532000 },
  { resort: "소노벨 청송", checkIn: "2026-05-03", checkOut: "2026-05-05", room: "스위트 파크뷰 더블/취사 (5인/8인)", price: 392000 },
  { resort: "소노벨 청송", checkIn: "2026-05-23", checkOut: "2026-05-25", room: "스위트 파크뷰 더블/클린 (5인/8인)", price: 510000 },
  { resort: "소노캄 델피노 고성", checkIn: "2026-05-08", checkOut: "2026-05-10", room: "스위트 설악마운틴 침대/취사 (5인/8인)", price: 492000 },
  { resort: "쏠비치 양양", checkIn: "2026-05-23", checkOut: "2026-05-25", room: "디럭스 스탠다드 패밀리 트윈 (2인/3인)", price: 552000 },
  { resort: "롯데리조트 속초", checkIn: "2026-05-08", checkOut: "2026-05-10", room: "콘도 스위트 트윈 (4인/6인)", price: 570000 },
  { resort: "롯데리조트 속초", checkIn: "2026-05-23", checkOut: "2026-05-25", room: "호텔 디럭스 패밀리트윈 (3인/3인)", price: 520000 },
  { resort: "롯데리조트 부여", checkIn: "2026-05-08", checkOut: "2026-05-10", room: "콘도 패밀리 트윈 (4인/4인)", price: 384000 },
  { resort: "롯데리조트 김해", checkIn: "2026-05-23", checkOut: "2026-05-25", room: "호텔 스위트B형 트윈온돌 (4인/5인)", price: 434000 },
];

async function seed() {
  // 기존 데이터 정리
  await prisma.notification.deleteMany();
  await prisma.waitlist.deleteMany();
  await prisma.usageHistory.deleteMany();
  await prisma.lotteryResult.deleteMany();
  await prisma.reservation.deleteMany();
  await prisma.roomAllocation.deleteMany();
  await prisma.resort.deleteMany();

  // 리조트 생성
  const resortMap = new Map<string, string>();
  for (const r of resorts) {
    const created = await prisma.resort.create({ data: r });
    resortMap.set(r.name, created.id);
  }

  // 5월 배정 생성
  for (const a of allocations) {
    const resortId = resortMap.get(a.resort);
    if (!resortId) continue;
    await prisma.roomAllocation.create({
      data: {
        resortId,
        checkInDate: new Date(a.checkIn),
        checkOutDate: new Date(a.checkOut),
        roomType: a.room,
        pricePerNight: Math.round(a.price / 2), // 2박 기준 → 1박 단가
      },
    });
  }

  console.log(`Seeded: ${resorts.length} resorts, ${allocations.length} allocations`);
  process.exit(0);
}

seed();
