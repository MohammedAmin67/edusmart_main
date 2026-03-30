import React, { useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
} from "recharts";
import {
  TrendingUp,
  Clock,
  Target,
  Award,
  BarChart3,
  Activity,
  Zap,
} from "lucide-react";
import { useUser } from "../context/UserContext";
import { analyticsData } from "../../data/mockData";

// Custom Tooltip Components (dark mode friendly)
const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-card border border-border rounded-xl p-3 shadow-lg">
        <p className="text-sm font-bold text-foreground mb-2">{label}</p>
        {payload.map((entry, index) => (
          <p key={index} className="text-sm text-foreground">
            <span className="font-semibold">{entry.name}:</span>{" "}
            <span className="font-bold" style={{ color: entry.color }}>
              {entry.value}
            </span>
          </p>
        ))}
      </div>
    );
  }
  return null;
};

const CustomPieTooltip = ({ active, payload }) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-card border border-border rounded-xl p-3 shadow-lg">
        <p className="text-sm font-bold text-foreground">{payload[0].name}</p>
        <p className="text-sm text-foreground">
          Progress:{" "}
          <span
            className="font-bold"
            style={{ color: payload[0].payload.color }}
          >
            {payload[0].value}%
          </span>
        </p>
      </div>
    );
  }
  return null;
};

const CustomRadarTooltip = ({ active, payload }) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-card border border-border rounded-xl p-3 shadow-lg">
        <p className="text-sm font-bold text-foreground">
          {payload[0].payload.subject}
        </p>
        <p className="text-sm text-foreground">
          Proficiency:{" "}
          <span className="font-bold text-primary">{payload[0].value}/100</span>
        </p>
      </div>
    );
  }
  return null;
};

const AnalyticsCharts = () => {
  const { user } = useUser();
  const [timeRange, setTimeRange] = useState("week"); // week, month, year

  const timeRanges = [
    { value: "week", label: "Week" },
    { value: "month", label: "Month" },
    { value: "year", label: "Year" },
  ];

  /**
   * Build chart datasets based on selected range.
   * `analyticsData[timeRange]` has parallel arrays: labels, xpData, lessonsData, timeData, accuracyData
   */
  const activitySeries = useMemo(() => {
    const range = analyticsData?.[timeRange] || analyticsData.week;

    const labels = range.labels || [];
    const xpData = range.xpData || [];
    const lessonsData = range.lessonsData || [];
    const timeData = range.timeData || [];
    const accuracyData = range.accuracyData || [];

    return labels.map((label, i) => ({
      name: label,
      xp: xpData[i] ?? 0,
      lessons: lessonsData[i] ?? 0,
      time: timeData[i] ?? 0,
      accuracy: accuracyData[i] ?? 0,
    }));
  }, [timeRange]);

  const courseProgress = useMemo(() => {
    const perf = analyticsData?.coursePerformance || [];
    return perf.map((c) => ({
      name: c.name,
      value: c.progress,
      color: c.color,
    }));
  }, []);

  const skillsData = useMemo(() => {
    // Your analyticsData.skillsData is {subject, value, fullMark}
    // Recharts radar expects a consistent key (we'll use "value")
    const s = analyticsData?.skillsData || [];
    return s.map((x) => ({
      subject: x.subject,
      value: x.value,
      fullMark: x.fullMark ?? 100,
    }));
  }, []);

  const rangeSummary = analyticsData?.[timeRange] || analyticsData.week;

  const stats = useMemo(() => {
    const totalXP = rangeSummary.totalXP ?? 0;
    const totalLessons = rangeSummary.totalLessons ?? 0;
    const avgAccuracy = rangeSummary.avgAccuracy ?? 0;

    // time is stored as minutes in analyticsData
    const totalTimeMinutes = rangeSummary.totalTime ?? 0;
    const totalTimeHours = (totalTimeMinutes / 60).toFixed(1);

    // "change" is mocked as improvement
    const improvement = rangeSummary.improvement ?? 0;
    const changeText =
      improvement >= 0 ? `+${improvement}%` : `${improvement}%`;

    return [
      {
        icon: TrendingUp,
        label: "Total XP",
        value: user?.totalXP || totalXP,
        change: changeText,
        changePositive: improvement >= 0,
        color: "text-primary",
        bgColor: "bg-primary/10",
      },
      {
        icon: Clock,
        label: "Study Time",
        value: `${totalTimeHours}h`,
        change: changeText,
        changePositive: improvement >= 0,
        color: "text-accent",
        bgColor: "bg-accent/10",
      },
      {
        icon: Target,
        label: "Accuracy",
        value: `${avgAccuracy}%`,
        change: changeText,
        changePositive: improvement >= 0,
        color: "text-success",
        bgColor: "bg-success/10",
      },
      {
        icon: Award,
        label: "Lessons",
        value: `${totalLessons}`,
        change: changeText,
        changePositive: improvement >= 0,
        color: "text-warning",
        bgColor: "bg-warning/10",
      },
    ];
  }, [rangeSummary, user]);

  const headerSubtitle = useMemo(() => {
    if (timeRange === "week") return "Last 7 days";
    if (timeRange === "month") return "Last 4 weeks";
    return "Last 12 months";
  }, [timeRange]);

  const timeUnitLabel = useMemo(() => {
    // Your mock timeData is minutes across all ranges
    if (timeRange === "year") return "Minutes per month";
    if (timeRange === "month") return "Minutes per week";
    return "Minutes per day";
  }, [timeRange]);

  const renderCustomLabel = ({ name, value }) => `${name}: ${value}%`;

  return (
    <div className="min-h-screen bg-background transition-colors duration-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 sm:pt-6 lg:pt-8 pb-8 space-y-6 sm:space-y-8">
        {/* Header */}
        <motion.div
          className="space-y-1"
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black text-foreground">
            Analytics <span className="gradient-text">Dashboard</span>
          </h1>
          <p className="text-sm sm:text-base text-muted-foreground font-medium">
            Track your learning progress and performance
          </p>
        </motion.div>

        {/* Time Range Selector */}
        <motion.div
          className="flex gap-2 overflow-x-auto pb-2"
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.1 }}
        >
          {timeRanges.map((range) => (
            <button
              key={range.value}
              onClick={() => setTimeRange(range.value)}
              className={`px-4 py-2 rounded-xl font-semibold text-sm whitespace-nowrap transition-all duration-300 ${
                timeRange === range.value
                  ? "bg-primary text-primary-foreground shadow-md"
                  : "bg-card text-muted-foreground hover:bg-muted border border-border"
              }`}
            >
              {range.label}
            </button>
          ))}
        </motion.div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5 lg:gap-6">
          {stats.map((stat, index) => (
            <motion.div
              key={stat.label}
              className="bg-card rounded-2xl p-5 sm:p-6 border border-border hover:border-primary/30 transition-all duration-300 hover:shadow-lg"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 + index * 0.05 }}
              whileHover={{ y: -4 }}
            >
              <div className="flex items-start justify-between mb-4">
                <div
                  className={`w-12 h-12 ${stat.bgColor} rounded-xl flex items-center justify-center`}
                >
                  <stat.icon className={`w-6 h-6 ${stat.color}`} />
                </div>
                <span
                  className={`text-xs font-bold px-2 py-1 rounded-full ${
                    stat.changePositive
                      ? "bg-success/10 text-success"
                      : "bg-destructive/10 text-destructive"
                  }`}
                >
                  {stat.change}
                </span>
              </div>
              <p className="text-xs text-muted-foreground font-semibold mb-1">
                {stat.label}
              </p>
              <p className="text-2xl sm:text-3xl font-black text-foreground">
                {stat.value}
              </p>
            </motion.div>
          ))}
        </div>

        {/* Charts Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 sm:gap-8">
          {/* XP Progress Chart */}
          <motion.div
            className="bg-card rounded-2xl p-5 sm:p-6 lg:p-8 border border-border shadow-lg"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2 }}
          >
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 bg-primary/10 rounded-xl flex items-center justify-center">
                <TrendingUp className="w-5 h-5 text-primary" />
              </div>
              <div>
                <h3 className="text-lg sm:text-xl font-black text-foreground">
                  XP Progress
                </h3>
                <p className="text-xs text-muted-foreground">
                  {headerSubtitle}
                </p>
              </div>
            </div>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={activitySeries}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="hsl(var(--border))"
                />
                <XAxis
                  dataKey="name"
                  stroke="hsl(var(--muted-foreground))"
                  style={{ fontSize: "12px" }}
                />
                <YAxis
                  stroke="hsl(var(--muted-foreground))"
                  style={{ fontSize: "12px" }}
                />
                <Tooltip content={<CustomTooltip />} />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="xp"
                  name="XP"
                  stroke="hsl(var(--primary))"
                  strokeWidth={3}
                  dot={{ fill: "hsl(var(--primary))", r: 5 }}
                  activeDot={{ r: 7 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </motion.div>

          {/* Study Time Chart */}
          <motion.div
            className="bg-card rounded-2xl p-5 sm:p-6 lg:p-8 border border-border shadow-lg"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.3 }}
          >
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 bg-accent/10 rounded-xl flex items-center justify-center">
                <Clock className="w-5 h-5 text-accent" />
              </div>
              <div>
                <h3 className="text-lg sm:text-xl font-black text-foreground">
                  Study Time
                </h3>
                <p className="text-xs text-muted-foreground">{timeUnitLabel}</p>
              </div>
            </div>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={activitySeries}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="hsl(var(--border))"
                />
                <XAxis
                  dataKey="name"
                  stroke="hsl(var(--muted-foreground))"
                  style={{ fontSize: "12px" }}
                />
                <YAxis
                  stroke="hsl(var(--muted-foreground))"
                  style={{ fontSize: "12px" }}
                />
                <Tooltip content={<CustomTooltip />} />
                <Legend />
                <Bar
                  dataKey="time"
                  name="Minutes"
                  fill="hsl(var(--accent))"
                  radius={[8, 8, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </motion.div>

          {/* Course Progress Pie */}
          <motion.div
            className="bg-card rounded-2xl p-5 sm:p-6 lg:p-8 border border-border shadow-lg"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
          >
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 bg-success/10 rounded-xl flex items-center justify-center">
                <BarChart3 className="w-5 h-5 text-success" />
              </div>
              <div>
                <h3 className="text-lg sm:text-xl font-black text-foreground">
                  Course Progress
                </h3>
                <p className="text-xs text-muted-foreground">Completion rate</p>
              </div>
            </div>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={courseProgress}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={renderCustomLabel}
                  outerRadius={100}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {courseProgress.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip content={<CustomPieTooltip />} />
              </PieChart>
            </ResponsiveContainer>
          </motion.div>

          {/* Skills Radar */}
          <motion.div
            className="bg-card rounded-2xl p-5 sm:p-6 lg:p-8 border border-border shadow-lg"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
          >
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 bg-warning/10 rounded-xl flex items-center justify-center">
                <Activity className="w-5 h-5 text-warning" />
              </div>
              <div>
                <h3 className="text-lg sm:text-xl font-black text-foreground">
                  Skills Overview
                </h3>
                <p className="text-xs text-muted-foreground">
                  Proficiency levels
                </p>
              </div>
            </div>
            <ResponsiveContainer width="100%" height={300}>
              <RadarChart data={skillsData}>
                <PolarGrid stroke="hsl(var(--border))" />
                <PolarAngleAxis
                  dataKey="subject"
                  stroke="hsl(var(--muted-foreground))"
                  style={{ fontSize: "12px" }}
                />
                <PolarRadiusAxis
                  stroke="hsl(var(--muted-foreground))"
                  style={{ fontSize: "10px" }}
                />
                <Radar
                  name="Skills"
                  dataKey="value"
                  stroke="hsl(var(--primary))"
                  fill="hsl(var(--primary))"
                  fillOpacity={0.6}
                />
                <Tooltip content={<CustomRadarTooltip />} />
              </RadarChart>
            </ResponsiveContainer>
          </motion.div>
        </div>

        {/* Insights Card */}
        <motion.div
          className="bg-gradient-to-br from-primary/5 via-accent/5 to-primary/5 rounded-2xl p-6 sm:p-8 border border-border relative overflow-hidden"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
        >
          <div className="absolute top-0 right-0 w-48 h-48 sm:w-64 sm:h-64 bg-primary/5 rounded-full blur-3xl" />

          <div className="relative z-10">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 bg-primary/10 rounded-xl flex items-center justify-center flex-shrink-0">
                <Zap className="w-6 h-6 text-primary" />
              </div>
              <div className="flex-1">
                <h3 className="text-xl sm:text-2xl font-black text-foreground mb-3">
                  📊{" "}
                  {timeRange === "week"
                    ? "Weekly"
                    : timeRange === "month"
                      ? "Monthly"
                      : "Yearly"}{" "}
                  Insights
                </h3>

                <div className="space-y-2 text-sm sm:text-base text-muted-foreground">
                  <p>
                    ✨ Best performance:{" "}
                    <span className="font-bold text-primary">
                      {rangeSummary.bestDay}
                    </span>{" "}
                    with{" "}
                    <span className="font-bold text-primary">
                      {rangeSummary.bestXP} XP
                    </span>
                  </p>
                  <p>
                    📈 Improvement:{" "}
                    <span className="font-bold text-success">
                      {rangeSummary.improvement}%
                    </span>
                  </p>
                  <p>
                    🎯 Avg accuracy:{" "}
                    <span className="font-bold text-warning">
                      {rangeSummary.avgAccuracy}%
                    </span>
                  </p>
                  <p>
                    ⏱️ Total study time:{" "}
                    <span className="font-bold text-accent">
                      {(rangeSummary.totalTime / 60).toFixed(1)}h
                    </span>
                  </p>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default AnalyticsCharts;
