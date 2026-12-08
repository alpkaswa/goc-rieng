import { useCallback, useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  ChevronLeft,
  ChevronRight,
  PenLine,
  BookOpen,
  Calendar as CalendarIcon,
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { formatVietnameseDateFull, getTodayIsoDate } from '../lib/api';
import { computeDashboardOverview, type DashboardOverviewData } from '../lib/firebaseService';
import { MOOD_MAP, type MoodId } from '../shared/moods';
import { RefreshButton } from '../components/RefreshButton';

interface TrendPoint {
  date: string;
  label: string;
  avgValence: number | null;
  primaryMood: MoodId | null;
  entryCount: number;
}

type DashboardResponse = DashboardOverviewData;

function MoodTrendSvgChart({
  series,
  hoveredIdx,
  onHover,
}: {
  series: TrendPoint[];
  hoveredIdx: number | null;
  onHover: (idx: number | null) => void;
}) {
  const width = 680;
  const height = 210;
  const padL = 36;
  const padR = 16;
  const padT = 20;
  const padB = 34;
  const chartW = width - padL - padR;
  const chartH = height - padT - padB;

  const points = series.map((pt, idx) => {
    const x =
      series.length === 1
        ? padL + chartW / 2
        : padL + (idx / (series.length - 1)) * chartW;
    const y =
      pt.avgValence !== null
        ? padT + ((5 - pt.avgValence) / 4) * chartH
        : null;
    return { ...pt, x, y, idx };
  });

  const validPoints = points.filter((p): p is typeof p & { y: number } => p.y !== null);
  const pathD = validPoints
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');

  const yLabels = [
    { val: 5, text: 'Rất vui' },
    { val: 3, text: 'Cân bằng' },
    { val: 1, text: 'Trầm lắng' },
  ];

  return (
    <div className="w-full overflow-x-auto">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full min-w-[460px] h-[210px] select-none"
        role="img"
        aria-label="Biểu đồ xu hướng tâm trạng"
      >
        {yLabels.map((yl) => {
          const y = padT + ((5 - yl.val) / 4) * chartH;
          return (
            <g key={yl.val}>
              <line
                x1={padL}
                y1={y}
                x2={width - padR}
                y2={y}
                stroke="currentColor"
                className="text-[#E5DED4] dark:text-[#32302B]"
                strokeDasharray="4 4"
              />
              <text
                x={padL - 8}
                y={y + 3}
                textAnchor="end"
                className="fill-[#666666] dark:fill-[#A6A095] text-[10px]"
              >
                {yl.text}
              </text>
            </g>
          );
        })}

        {pathD && (
          <path
            d={pathD}
            fill="none"
            stroke="#5B6E52"
            strokeWidth={2.5}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}

        {points.map((pt) => {
          const showLabel =
            series.length <= 10 || pt.idx === 0 || pt.idx === series.length - 1 || pt.idx % 5 === 0;
          const isHovered = hoveredIdx === pt.idx;
          return (
            <g
              key={pt.date}
              onMouseEnter={() => onHover(pt.idx)}
              onMouseLeave={() => onHover(null)}
              onClick={() => onHover(pt.idx)}
              className="cursor-pointer"
            >
              <rect
                x={pt.x - 10}
                y={padT}
                width={20}
                height={chartH}
                fill="transparent"
              />
              {pt.y !== null ? (
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={isHovered ? 6 : 4}
                  fill={
                    pt.primaryMood && MOOD_MAP[pt.primaryMood]
                      ? MOOD_MAP[pt.primaryMood].dotColor
                      : '#5B6E52'
                  }
                  stroke="#FAF8F3"
                  strokeWidth={2}
                />
              ) : (
                <circle
                  cx={pt.x}
                  cy={padT + chartH}
                  r={2}
                  className="fill-[#D6CFC5] dark:fill-[#3D3A34]"
                />
              )}

              {showLabel && (
                <text
                  x={pt.x}
                  y={height - 8}
                  textAnchor="middle"
                  className="fill-[#666666] dark:fill-[#A6A095] text-[10px] font-mono-nums"
                >
                  {pt.label}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export function DashboardPage() {
  const { user, navigate, communityVersion, showToast } = useApp();

  const [range, setRange] = useState<'day' | 'week' | 'month' | 'year'>('month');
  const [selectedMonth, setSelectedMonth] = useState(() => getTodayIsoDate().slice(0, 7));
  const [trendMode, setTrendMode] = useState<'7' | '30'>('7');
  const [hoveredTrendIdx, setHoveredTrendIdx] = useState<number | null>(null);
  const [selectedDay, setSelectedDay] = useState<string | null>(getTodayIsoDate());

  const [data, setData] = useState<DashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);

  const loadDashboard = useCallback(
    async (opts?: { throwOnError?: boolean }) => {
      if (!user) {
        setLoading(false);
        return;
      }
      setLoading(true);
      try {
        const res = await computeDashboardOverview(user.id, range, selectedMonth);
        setData(res);
      } catch (err) {
        if (opts?.throwOnError) throw err;
        showToast(
          err instanceof Error ? err.message : 'Không thể tải dữ liệu thống kê.',
          'error'
        );
      } finally {
        setLoading(false);
      }
    },
    [range, selectedMonth, showToast, user]
  );

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard, communityVersion]);

  const shiftMonth = (delta: number) => {
    const [y, m] = selectedMonth.split('-').map(Number);
    const dt = new Date(y, m - 1 + delta, 1);
    const nextYm = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
    setSelectedMonth(nextYm);
    setSelectedDay(null);
  };

  const rangeLabels: { id: 'day' | 'week' | 'month' | 'year'; label: string }[] = [
    { id: 'day', label: 'Hôm nay' },
    { id: 'week', label: 'Tuần qua' },
    { id: 'month', label: 'Tháng qua' },
    { id: 'year', label: 'Năm nay' },
  ];

  // Build monthly calendar grid
  const [calYear, calMonth] = selectedMonth.split('-').map(Number);
  const daysInMonth = new Date(calYear, calMonth, 0).getDate();
  const firstWeekdayRaw = new Date(calYear, calMonth - 1, 1).getDay(); // 0 = Sun
  const mondayStartOffset = (firstWeekdayRaw + 6) % 7; // Mon=0..Sun=6
  const monthHeading = new Date(calYear, calMonth - 1, 1).toLocaleDateString('vi-VN', {
    month: 'long',
    year: 'numeric',
  });

  const activeTrendSeries =
    data && trendMode === '7' ? data.trend7Days : data ? data.trend30Days : [];
  const hoveredPoint =
    hoveredTrendIdx !== null && activeTrendSeries[hoveredTrendIdx]
      ? activeTrendSeries[hoveredTrendIdx]
      : null;

  const maxMoodCount = data
    ? Math.max(1, ...data.moodDistribution.map((m) => m.count))
    : 1;
  const maxMonthCount = data
    ? Math.max(1, ...data.habits.monthlyCounts.map((m) => m.count))
    : 1;

  const selectedDayInfo =
    data && selectedDay ? data.calendarDays[selectedDay] ?? null : null;

  const joyfulCount = data
    ? data.moodDistribution
        .filter((m) => ['joyful', 'happy', 'peaceful', 'grateful'].includes(m.id))
        .reduce((s, m) => s + m.count, 0)
    : 0;
  const heavyCount = data
    ? data.moodDistribution
        .filter((m) => ['sad', 'hurt', 'angry', 'anxious', 'tired', 'lonely'].includes(m.id))
        .reduce((s, m) => s + m.count, 0)
    : 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28 }}
      className="space-y-8"
    >
      {/* Header + Time Range Filter */}
      <div className="pb-6 border-b site-hairline flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-serif-display text-3xl sm:text-4xl font-semibold text-[#2F2D2A] dark:text-[#EFECE6]">
            Theo dõi cảm xúc & thói quen
          </h1>
          <p className="mt-2 text-sm sm:text-base text-[#666666] dark:text-[#A6A095]">
            Thống kê từ các bài nhật ký và bản ghi âm của bạn.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start">
          <RefreshButton
            compact
            onRefresh={() => loadDashboard({ throwOnError: true })}
            ariaLabel="Làm mới thống kê cảm xúc"
          />
          <div className="flex items-center gap-1 p-1 bg-[#EDE6DC]/80 dark:bg-[#292723] rounded-xl">
            {rangeLabels.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setRange(item.id)}
                className={`px-3.5 py-2 min-h-[38px] text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                  range === item.id
                    ? 'bg-white dark:bg-[#201F1C] text-[#2F2D2A] dark:text-[#EFECE6] shadow-xs'
                    : 'text-[#666666] dark:text-[#A6A095] hover:text-[#2F2D2A] dark:hover:text-[#EFECE6]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Unified Architectural 5-Metric Strip */}
      {loading && !data ? (
        <div className="h-28 rounded-2xl site-paper-sheet border animate-pulse" />
      ) : data ? (
        <>
          <section className="site-paper-sheet rounded-2xl border backdrop-blur-xs grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 divide-y sm:divide-y-0 sm:divide-x site-hairline">
            <div className="p-5 sm:p-6">
              <p className="text-xs text-[#666666] dark:text-[#A6A095]">Tổng bài nhật ký</p>
              <p className="mt-2 font-mono-nums text-3xl font-semibold text-[#2F2D2A] dark:text-[#EFECE6]">
                {data.summary.totalEntries}
              </p>
              <p className="mt-1 text-[11px] text-[#8F8174] font-mono-nums">
                Tất cả: {data.summary.totalAllEntries} bài
              </p>
            </div>

            <div className="p-5 sm:p-6">
              <p className="text-xs text-[#666666] dark:text-[#A6A095]">Ngày ghi cảm xúc</p>
              <p className="mt-2 font-mono-nums text-3xl font-semibold text-[#2F2D2A] dark:text-[#EFECE6]">
                {data.summary.moodLoggedDays}
              </p>
              <p className="mt-1 text-[11px] text-[#8F8174]">Trong khoảng đã chọn</p>
            </div>

            <div className="p-5 sm:p-6">
              <p className="text-xs text-[#666666] dark:text-[#A6A095]">Số bản ghi âm</p>
              <p className="mt-2 font-mono-nums text-3xl font-semibold text-[#2F2D2A] dark:text-[#EFECE6]">
                {data.summary.voiceCount}
              </p>
              <p className="mt-1 text-[11px] text-[#8F8174]">Bản ghi âm riêng tư</p>
            </div>

            <div className="p-5 sm:p-6">
              <p className="text-xs text-[#666666] dark:text-[#A6A095]">Chuỗi ngày liên tiếp</p>
              <p className="mt-2 font-mono-nums text-3xl font-semibold text-[#5B6E52] dark:text-[#9CB092]">
                {data.summary.streakDays}
              </p>
              <p className="mt-1 text-[11px] text-[#8F8174]">Ngày viết đều đặn</p>
            </div>

            <div className="col-span-2 sm:col-span-1 p-5 sm:p-6">
              <p className="text-xs text-[#666666] dark:text-[#A6A095]">Tổng số từ đã viết</p>
              <p className="mt-2 font-mono-nums text-3xl font-semibold text-[#2F2D2A] dark:text-[#EFECE6]">
                {data.summary.totalWords.toLocaleString('vi-VN')}
              </p>
              <p className="mt-1 text-[11px] text-[#8F8174]">Tổng số từ</p>
            </div>
          </section>

          {/* Charts Row: Trend + Distribution */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* 7-day / 30-day Mood Trend */}
            <div className="lg:col-span-7 site-paper-sheet rounded-2xl border p-6 sm:p-7 backdrop-blur-xs">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <div>
                  <h2 className="font-serif-display text-xl font-semibold text-[#2F2D2A] dark:text-[#EFECE6]">
                    Biểu đồ tâm trạng
                  </h2>
                  <p className="mt-0.5 text-xs text-[#666666] dark:text-[#A6A095]">
                    {hoveredPoint
                      ? `${hoveredPoint.label}: ${
                          hoveredPoint.primaryMood && MOOD_MAP[hoveredPoint.primaryMood]
                            ? `${MOOD_MAP[hoveredPoint.primaryMood].emoji} ${
                                MOOD_MAP[hoveredPoint.primaryMood].label
                              }`
                            : 'Chưa ghi nhận'
                        } · ${hoveredPoint.entryCount} bài`
                      : 'Di chuột hoặc chạm vào điểm để xem chi tiết từng ngày'}
                  </p>
                </div>

                <div className="flex items-center gap-1 p-1 bg-[#EDE6DC]/70 dark:bg-[#292723] rounded-xl">
                  <button
                    type="button"
                    onClick={() => {
                      setTrendMode('7');
                      setHoveredTrendIdx(null);
                    }}
                    className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                      trendMode === '7'
                        ? 'bg-white dark:bg-[#201F1C] text-[#2F2D2A] dark:text-[#EFECE6]'
                        : 'text-[#666666] dark:text-[#A6A095]'
                    }`}
                  >
                    7 ngày
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTrendMode('30');
                      setHoveredTrendIdx(null);
                    }}
                    className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                      trendMode === '30'
                        ? 'bg-white dark:bg-[#201F1C] text-[#2F2D2A] dark:text-[#EFECE6]'
                        : 'text-[#666666] dark:text-[#A6A095]'
                    }`}
                  >
                    30 ngày
                  </button>
                </div>
              </div>

              <MoodTrendSvgChart
                series={activeTrendSeries}
                hoveredIdx={hoveredTrendIdx}
                onHover={setHoveredTrendIdx}
              />

              <div className="mt-4 pt-4 border-t border-[#E5DED4] dark:border-[#32302B] flex flex-wrap items-center justify-between gap-4 text-xs text-[#666666] dark:text-[#A6A095]">
                <span>
                  Cảm xúc tích cực & bình yên:{' '}
                  <strong className="font-mono-nums text-[#2F2D2A] dark:text-[#EFECE6]">
                    {joyfulCount} lượt
                  </strong>
                </span>
                <span>
                  Ngày buồn, lo lắng hoặc mệt mỏi:{' '}
                  <strong className="font-mono-nums text-[#2F2D2A] dark:text-[#EFECE6]">
                    {heavyCount} lượt
                  </strong>
                </span>
              </div>
            </div>

            {/* Emotion Distribution */}
            <div className="lg:col-span-5 site-paper-sheet rounded-2xl border p-6 sm:p-7 backdrop-blur-xs">
              <h2 className="font-serif-display text-xl font-semibold text-[#2F2D2A] dark:text-[#EFECE6]">
                Phân bố cảm xúc
              </h2>
              <p className="mt-0.5 text-xs text-[#666666] dark:text-[#A6A095] mb-5">
                Tần suất 11 trạng thái cảm xúc bạn đã ghi nhận
              </p>

              <div className="space-y-3">
                {data.moodDistribution.map((m) => (
                  <div key={m.id} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[#2F2D2A] dark:text-[#EFECE6] flex items-center gap-2">
                        <span aria-hidden="true">{m.emoji}</span>
                        <span>{m.label}</span>
                      </span>
                      <span className="font-mono-nums text-[#666666] dark:text-[#A6A095]">
                        {m.count}
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-[#EDE6DC]/70 dark:bg-[#292723] overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${m.count === 0 ? 0 : Math.max(6, (m.count / maxMoodCount) * 100)}%`,
                          backgroundColor: m.dotColor,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* Monthly Mood Calendar + Selected Day Drawer */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-7 site-paper-sheet rounded-2xl border p-6 sm:p-7 backdrop-blur-xs">
              <div className="flex items-center justify-between gap-4 mb-5">
                <div>
                  <h2 className="font-serif-display text-xl font-semibold text-[#2F2D2A] dark:text-[#EFECE6]">
                    Lịch cảm xúc
                  </h2>
                  <p className="text-xs text-[#666666] dark:text-[#A6A095] capitalize mt-0.5">
                    {monthHeading} · Nhấn vào ngày để xem lại nhật ký
                  </p>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => shiftMonth(-1)}
                    className="w-10 h-10 rounded-xl border border-[#E5DED4] dark:border-[#32302B] flex items-center justify-center text-[#2F2D2A] dark:text-[#EFECE6] hover:bg-[#EDE6DC]/60 dark:hover:bg-[#292723]"
                    aria-label="Tháng trước"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => shiftMonth(1)}
                    className="w-10 h-10 rounded-xl border border-[#E5DED4] dark:border-[#32302B] flex items-center justify-center text-[#2F2D2A] dark:text-[#EFECE6] hover:bg-[#EDE6DC]/60 dark:hover:bg-[#292723]"
                    aria-label="Tháng sau"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] font-medium text-[#666666] dark:text-[#A6A095] mb-2">
                {['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map((w) => (
                  <div key={w} className="py-1">
                    {w}
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-7 gap-1.5">
                {Array.from({ length: mondayStartOffset }).map((_, i) => (
                  <div key={`empty-${i}`} className="aspect-square" />
                ))}
                {Array.from({ length: daysInMonth }).map((_, idx) => {
                  const dayNum = idx + 1;
                  const dateStr = `${selectedMonth}-${String(dayNum).padStart(2, '0')}`;
                  const info = data.calendarDays[dateStr];
                  const primaryMood = info?.moods[0];
                  const moodDef = primaryMood ? MOOD_MAP[primaryMood] : null;
                  const isSelected = selectedDay === dateStr;

                  return (
                    <button
                      key={dateStr}
                      type="button"
                      onClick={() => setSelectedDay(dateStr)}
                      className={`aspect-square rounded-xl border flex flex-col items-center justify-center gap-0.5 transition-all ${
                        isSelected
                          ? 'border-[#5B6E52] ring-2 ring-[#5B6E52]/30'
                          : 'border-[#E5DED4] dark:border-[#32302B] hover:border-[#B8A99A]'
                      } ${
                        info
                          ? 'bg-[#FAF8F3] dark:bg-[#262521]'
                          : 'bg-transparent text-[#666666] dark:text-[#A6A095]'
                      }`}
                    >
                      <span className="text-[11px] font-mono-nums">{dayNum}</span>
                      {moodDef ? (
                        <span className="text-sm leading-none" aria-label={moodDef.label}>
                          {moodDef.emoji}
                        </span>
                      ) : info ? (
                        <span className="w-1.5 h-1.5 rounded-full bg-[#8CA597]" />
                      ) : (
                        <span className="h-3.5" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Selected Day Details */}
            <div className="lg:col-span-5 site-paper-sheet rounded-2xl border p-6 sm:p-7 flex flex-col justify-between backdrop-blur-xs">
              <div>
                <div className="flex items-center gap-2 text-xs text-[#666666] dark:text-[#A6A095]">
                  <CalendarIcon className="w-4 h-4 text-[#8F8174]" />
                  <span>{selectedDay ? formatVietnameseDateFull(selectedDay) : 'Chọn một ngày'}</span>
                </div>

                <h3 className="mt-2 font-serif-display text-xl font-semibold text-[#2F2D2A] dark:text-[#EFECE6]">
                  Nhật ký ngày đã chọn
                </h3>

                {!selectedDay ? (
                  <p className="mt-4 text-sm text-[#666666] dark:text-[#A6A095]">
                    Hãy chạm vào một ô trên lịch để xem lại cảm xúc và bài viết trong ngày hôm đó.
                  </p>
                ) : !selectedDayInfo ? (
                  <div className="mt-6 py-6 text-center rounded-2xl bg-[#FAF8F3] dark:bg-[#171614] border border-[#E5DED4] dark:border-[#32302B] px-4">
                    <p className="text-sm text-[#666666] dark:text-[#A6A095]">
                      Bạn chưa ghi lại nhật ký hay cảm xúc nào trong ngày này.
                    </p>
                    <button
                      type="button"
                      onClick={() => navigate('diary', { prefillDate: selectedDay })}
                      className="mt-4 px-4 py-2.5 min-h-[42px] rounded-xl bg-[#5B6E52] hover:bg-[#4B5C43] text-white text-xs font-medium inline-flex items-center gap-1.5"
                    >
                      <PenLine className="w-3.5 h-3.5" />
                      <span>Viết bổ sung cho ngày này</span>
                    </button>
                  </div>
                ) : (
                  <div className="mt-4 space-y-4">
                    {selectedDayInfo.moods.length > 0 && (
                      <div className="flex flex-wrap gap-x-3 gap-y-1 text-sm text-[#2F2D2A] dark:text-[#EFECE6]">
                        {selectedDayInfo.moods.map((m) => (
                          <span key={m}>
                            {MOOD_MAP[m]?.emoji} {MOOD_MAP[m]?.label}
                          </span>
                        ))}
                      </div>
                    )}

                    <div className="divide-y divide-[#E5DED4] dark:divide-[#32302B]">
                      {selectedDayInfo.entries.map((e) => (
                        <div key={e.id} className="py-3 first:pt-0">
                          <div className="flex items-start justify-between gap-2">
                            <h4 className="font-serif-display text-base font-semibold text-[#2F2D2A] dark:text-[#EFECE6]">
                              {e.title}
                            </h4>
                            <button
                              type="button"
                              onClick={() => navigate('diary', { editEntryId: e.id })}
                              className="text-xs font-medium text-[#5B6E52] dark:text-[#9CB092] hover:underline shrink-0"
                            >
                              Mở
                            </button>
                          </div>
                          <p className="mt-1 text-xs text-[#666666] dark:text-[#A6A095] line-clamp-3 leading-relaxed">
                            {e.content}
                          </p>
                        </div>
                      ))}

                      {selectedDayInfo.voices.map((v) => (
                        <div key={v.id} className="py-3">
                          <p className="text-xs font-medium text-[#5B6E52] dark:text-[#9CB092]">
                            Bản ghi âm · {v.title}
                          </p>
                          {v.transcript && (
                            <p className="mt-1 text-xs text-[#666666] dark:text-[#A6A095] line-clamp-2">
                              {v.transcript}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {selectedDay && selectedDayInfo && (
                <button
                  type="button"
                  onClick={() => navigate('diary', { prefillDate: selectedDay })}
                  className="mt-6 w-full py-2.5 min-h-[42px] rounded-xl border border-[#E5DED4] dark:border-[#32302B] text-xs font-medium text-[#2F2D2A] dark:text-[#EFECE6] hover:bg-[#EDE6DC]/60 dark:hover:bg-[#292723] inline-flex items-center justify-center gap-1.5"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>Viết thêm cho ngày này</span>
                </button>
              )}
            </div>
          </section>

          {/* Habit Tracking Section */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Writing Hours & Unlogged Days */}
            <div className="lg:col-span-5 site-paper-sheet rounded-2xl border p-6 sm:p-7 space-y-6 backdrop-blur-xs">
              <div>
                <h2 className="font-serif-display text-xl font-semibold text-[#2F2D2A] dark:text-[#EFECE6]">
                  Thời gian thường viết
                </h2>
                <p className="mt-0.5 text-xs text-[#666666] dark:text-[#A6A095]">
                  Khung giờ bạn hay viết nhất
                </p>
                <div className="mt-4 space-y-2.5">
                  {data.habits.timeBuckets.map((b) => (
                    <div key={b.id} className="flex items-center justify-between text-xs py-1.5 border-b border-[#E5DED4]/60 dark:border-[#32302B] last:border-0">
                      <span className="text-[#2F2D2A] dark:text-[#EFECE6]">{b.label}</span>
                      <span className="font-mono-nums font-medium text-[#5B6E52] dark:text-[#9CB092]">
                        {b.count} bài
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-4 border-t border-[#E5DED4] dark:border-[#32302B]">
                <h3 className="text-sm font-semibold text-[#2F2D2A] dark:text-[#EFECE6]">
                  Ngày chưa ghi cảm xúc trong tháng ({data.unloggedDaysInMonth.length} ngày)
                </h3>
                {data.unloggedDaysInMonth.length === 0 ? (
                  <p className="mt-2 text-xs text-[#5B6E52] dark:text-[#9CB092]">
                    Bạn đã ghi nhật ký đủ tất cả các ngày từ đầu tháng đến nay.
                  </p>
                ) : (
                  <div className="mt-2.5 flex flex-wrap gap-1.5 max-h-28 overflow-y-auto">
                    {data.unloggedDaysInMonth.slice(0, 18).map((d) => (
                      <button
                        key={d}
                        type="button"
                        onClick={() => navigate('diary', { prefillDate: d })}
                        className="px-2.5 py-1 rounded-lg bg-[#FAF8F3] dark:bg-[#171614] border border-[#E5DED4] dark:border-[#32302B] text-[11px] font-mono-nums text-[#666666] dark:text-[#A6A095] hover:border-[#5B6E52] hover:text-[#2F2D2A] dark:hover:text-[#EFECE6]"
                      >
                        {d.slice(8)}/{d.slice(5, 7)}
                      </button>
                    ))}
                    {data.unloggedDaysInMonth.length > 18 && (
                      <span className="text-[11px] text-[#666666] dark:text-[#A6A095] self-center px-1">
                        +{data.unloggedDaysInMonth.length - 18} ngày khác
                      </span>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Monthly Entries Volume */}
            <div className="lg:col-span-7 site-paper-sheet rounded-2xl border p-6 sm:p-7 backdrop-blur-xs">
              <h2 className="font-serif-display text-xl font-semibold text-[#2F2D2A] dark:text-[#EFECE6]">
                Số lượng bài viết theo tháng ({calYear})
              </h2>
              <p className="mt-0.5 text-xs text-[#666666] dark:text-[#A6A095] mb-6">
                Số bài viết theo từng tháng
              </p>

              <div className="grid grid-cols-12 gap-2 items-end h-44 pt-4">
                {data.habits.monthlyCounts.map((m) => {
                  const pct = m.count === 0 ? 4 : Math.max(12, Math.round((m.count / maxMonthCount) * 100));
                  return (
                    <div key={m.month} className="flex flex-col items-center justify-end h-full gap-1.5">
                      <span className="text-[11px] font-mono-nums text-[#666666] dark:text-[#A6A095]">
                        {m.count}
                      </span>
                      <div className="w-full flex-1 flex items-end">
                        <div
                          className={`w-full rounded-t-lg transition-all ${
                            m.count > 0
                              ? 'bg-[#A8B5A0] dark:bg-[#738A68]'
                              : 'bg-[#EDE6DC] dark:bg-[#292723]'
                          }`}
                          style={{ height: `${pct}%` }}
                        />
                      </div>
                      <span className="text-[11px] font-mono-nums text-[#666666] dark:text-[#A6A095]">
                        {m.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        </>
      ) : null}
    </motion.div>
  );
}
