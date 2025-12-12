import React, { useEffect, useMemo, useState } from "react";
import "@pages/newtab/Newtab.css";

type TimeZoneCard = {
	id: string;
	label: string;
	sublabel: string;
	timeZone: string;
	accent: string;
	overlap: string;
	note: string;
};

const TIMEZONES: TimeZoneCard[] = [
	{
		id: "mumbai",
		label: "Mumbai",
		sublabel: "India",
		timeZone: "Asia/Kolkata",
		accent: "linear-gradient(135deg, #34d399, #06b6d4)",
		overlap: "7:30 PM Mumbai → 2:00 PM London → 8:00 AM Illinois",
		note: "Best for early US + late India",
	},
	{
		id: "london",
		label: "London",
		sublabel: "United Kingdom",
		timeZone: "Europe/London",
		accent: "linear-gradient(135deg, #38bdf8, #6366f1)",
		overlap: "4:00 PM London → 10:00 AM Illinois → 9:30 PM Mumbai",
		note: "Good for end-of-day syncs",
	},
	{
		id: "illinois",
		label: "Illinois",
		sublabel: "United States (CT)",
		timeZone: "America/Chicago",
		accent: "linear-gradient(135deg, #f59e0b, #ef4444)",
		overlap: "9:00 AM Illinois → 3:00 PM London → 7:30 PM Mumbai",
		note: "Prime hours for US + Europe",
	},
];

function formatTime(date: Date, timeZone?: string) {
	return new Intl.DateTimeFormat("en-US", {
		hour: "2-digit",
		minute: "2-digit",
		second: "2-digit",
		hour12: true,
		timeZone,
	}).format(date);
}

function formatDate(date: Date, timeZone?: string) {
	return new Intl.DateTimeFormat("en-GB", {
		weekday: "long",
		month: "short",
		day: "numeric",
		timeZone,
	}).format(date);
}

function getOffsetLabel(date: Date, timeZone: string) {
	const part = new Intl.DateTimeFormat("en-US", {
		timeZone,
		timeZoneName: "shortOffset",
	})
		.formatToParts(date)
		.find((p) => p.type === "timeZoneName");

	return part?.value ?? "UTC";
}

function getOffsetMinutes(date: Date, timeZone: string) {
	const localOffset = -date.getTimezoneOffset(); // minutes from UTC
	const targetDate = new Date(date.toLocaleString("en-US", { timeZone }));
	const diffFromLocal = (targetDate.getTime() - date.getTime()) / 60000;
	return diffFromLocal + localOffset; // minutes from UTC for the target zone
}

function describeDifference(diffMinutes: number) {
	if (diffMinutes === 0) return "Same as you";

	const ahead = diffMinutes > 0;
	const abs = Math.abs(diffMinutes);
	const hours = Math.floor(abs / 60);
	const minutes = (abs % 60).toFixed(0);
	const minuteText = minutes ? `${minutes}m` : "";
	if (hours === 0 && Number(minutes) === 0) {
		return null;
	}
	return `${hours}h ${minuteText}`.trim() + (ahead ? " ahead" : " behind");
}

function getWeekNumber(date: Date) {
	const d = new Date(
		Date.UTC(date.getFullYear(), date.getMonth(), date.getDate())
	);
	const dayNum = d.getUTCDay() || 7;
	d.setUTCDate(d.getUTCDate() + 4 - dayNum);
	const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
	return Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
}

function getDayOfYear(date: Date) {
	const start = new Date(date.getFullYear(), 0, 0);
	const diff = date.getTime() - start.getTime();
	return Math.floor(diff / 86400000);
}

const revolutionsRef: React.MutableRefObject<
	Record<string, { lastSecond: number; turns: number }>
> = { current: {} as Record<string, { lastSecond: number; turns: number }> };

function getHandAngles(date: Date, id: string) {
	const hours = date.getHours() % 12;
	const minutes = date.getMinutes();
	const seconds = date.getSeconds();

	const state = revolutionsRef.current[id] ?? {
		lastSecond: seconds,
		turns: 0,
	};

	if (seconds < state.lastSecond) {
		state.turns += 1; // keep spinning forward at rollover
	}
	state.lastSecond = seconds;
	revolutionsRef.current[id] = state;

	const hourDeg = hours * 30 + minutes * 0.5 + seconds * (0.5 / 60);
	const minuteDeg = minutes * 6 + seconds * 0.1;
	const secondDeg = (seconds + state.turns * 60) * 6;

	return { hourDeg, minuteDeg, secondDeg };
}

export default function Newtab() {
	const [now, setNow] = useState<Date>(() => new Date());

	useEffect(() => {
		const id = window.setInterval(() => setNow(new Date()), 1000);
		return () => window.clearInterval(id);
	}, []);

	const localDateText = useMemo(() => formatDate(now), [now]);
	const localTimeText = useMemo(() => formatTime(now), [now]);
	const week = useMemo(() => getWeekNumber(now), [now]);
	const dayOfYear = useMemo(() => getDayOfYear(now), [now]);

	return (
		<div className="newtab-page">
			<div className="glow glow-left" />
			<div className="glow glow-right" />
			<main className="shell">
				<header className="top-bar">
					<div>
						<p className="eyebrow">Multiple Time Zones</p>
						<h1>World Clock Dashboard</h1>
						<p className="muted">
							Live clocks for London, Illinois, and Mumbai with sleek dials and
							instant offsets.
						</p>
					</div>
					<div className="local-card">
						<span className="pill pill-live">Live</span>
						<div className="local-time">
							{localTimeText} <span className="muted">Local</span>
						</div>
						<div className="local-date">{localDateText}</div>
						<div className="local-week">
							Week {week} • Day {dayOfYear}
						</div>
					</div>
				</header>

				<section className="card-grid">
					{TIMEZONES.map((zone) => {
						const offsetMinutes = getOffsetMinutes(now, zone.timeZone);
						const offsetLabel = getOffsetLabel(now, zone.timeZone);
						const targetDate = new Date(
							now.toLocaleString("en-US", { timeZone: zone.timeZone })
						);
						const { hourDeg, minuteDeg, secondDeg } = getHandAngles(
							targetDate,
							zone.id
						);
						return (
							<article key={zone.id} className="clock-card">
								<div
									className="card-accent"
									style={{ background: zone.accent }}
								/>
								<div className="card-header">
									<div>
										<p className="eyebrow">{zone.sublabel}</p>
										<h3>{zone.label}</h3>
									</div>
									<span className="pill pill-ghost">{offsetLabel}</span>
								</div>
								<div className="time-row">
									<div className="time-value">
										{formatTime(now, zone.timeZone)}
									</div>
									<div className="time-diff">
										{describeDifference(offsetMinutes)}
									</div>
								</div>
								<div className="clock-visual">
									<div className="clock-face">
										<div
											className="hand hand-hour"
											style={{
												transform: `translate(-50%, -100%) rotate(${hourDeg}deg)`,
											}}
										/>
										<div
											className="hand hand-minute"
											style={{
												transform: `translate(-50%, -100%) rotate(${minuteDeg}deg)`,
											}}
										/>
										<div
											className="hand hand-second"
											style={{
												transform: `translate(-50%, -100%) rotate(${secondDeg}deg)`,
											}}
										/>
										<div className="clock-center" />
									</div>
									<div className="clock-glow" />
								</div>
								<p className="date-line">{formatDate(now, zone.timeZone)}</p>
								<div className="meta-row">
									<div>
										<p className="label">Overlap idea</p>
										<p className="value">{zone.overlap}</p>
									</div>
									<div>
										<p className="label">Tip</p>
										<p className="value">{zone.note}</p>
									</div>
								</div>
							</article>
						);
					})}
				</section>
			</main>
		</div>
	);
}
