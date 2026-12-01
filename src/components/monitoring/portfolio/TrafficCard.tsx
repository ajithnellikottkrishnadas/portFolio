import Sparkline from "../shared/Sparkline";

export default function TrafficCard() {

  const data = [
    { time: "10:00", value: 400 },
    { time: "11:00", value: 650 },
    { time: "12:00", value: 900 },
    { time: "13:00", value: 1200 },
    { time: "14:00", value: 1400 },
  ];

  return (
    <div className="rounded-3xl border border-white/10 bg-white/5 p-6">

      <h3 className="text-xl text-white">
        Traffic
      </h3>

      <p className="mt-3 text-4xl font-bold text-white">
        1250
      </p>

      <p className="mb-4 text-slate-400">
        Requests/min
      </p>

      <Sparkline data={data} />

    </div>
  );
}