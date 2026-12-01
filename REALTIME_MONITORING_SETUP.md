# Real-Time Monitoring Setup (5-Second Refresh)

## Overview

You can now update your monitoring dashboard **every 5 seconds** like AWS CloudWatch dashboards. This gives you live, real-time metrics for CPU, Memory, Requests, and Errors.

---

## ⚡ How It Works

### Default Behavior (60-second refresh):
```
Fetch → Display → Wait 60s → Fetch → Display
```

### Real-Time Behavior (5-second refresh):
```
Fetch → Display → Wait 5s → Fetch → Display → Wait 5s → Fetch...
```

CloudWatch metrics update every 60 seconds, so you'll see the same data point for ~12 fetches (60s ÷ 5s), then it updates to new data.

---

## 🚀 Setup Options

### Option 1: Use Default 5-Second Refresh (Recommended)

The hook now defaults to 5-second refresh. No changes needed!

```tsx
import { useMonitoring } from '../hooks/useMonitoring';

export default function Dashboard() {
  // Automatically refreshes every 5 seconds
  const { portfolio, loading, error } = useMonitoring();
  
  return <div>Metrics update every 5 seconds ✅</div>;
}
```

### Option 2: Configure Custom Refresh Rate

Choose between 5s, 10s, 30s, or 60s:

```tsx
// 5 seconds (real-time)
const monitoring = useMonitoring({ refreshRate: 5 });

// 10 seconds (near real-time)
const monitoring = useMonitoring({ refreshRate: 10 });

// 30 seconds (balanced)
const monitoring = useMonitoring({ refreshRate: 30 });

// 60 seconds (standard, lowest cost)
const monitoring = useMonitoring({ refreshRate: 60 });
```

### Option 3: Add Refresh Rate Selector UI

Let users choose refresh rate from your dashboard:

```tsx
import RefreshRateSelector from '../shared/RefreshRateSelector';
import { RefreshRate } from '../shared/RefreshRateSelector';

export default function PortfolioMonitoring() {
  const [refreshRate, setRefreshRate] = useState<RefreshRate>(5);
  const { portfolio, loading } = useMonitoring({ refreshRate });

  return (
    <>
      <div className="flex justify-between items-center">
        <h2>Portfolio</h2>
        <RefreshRateSelector 
          selected={refreshRate} 
          onSelect={setRefreshRate}
        />
      </div>
      
      {/* Metrics update at selected rate */}
    </>
  );
}
```

---

## 💰 Cost Comparison

| Refresh Rate | Interval | Requests/hour | Requests/month | Est. Cost/month |
|---|---|---|---|---|
| 60s (default before) | Every 1 min | 60 | 43,200 | ~$0.50 |
| **5s (real-time)** | Every 5 sec | **720** | **518,400** | **~$6** |
| 10s | Every 10 sec | 360 | 259,200 | ~$3 |
| 30s | Every 30 sec | 120 | 86,400 | ~$1 |
| 60s | Every 1 min | 60 | 43,200 | ~$0.50 |

**Breakdown:**
- Lambda: `$0.0000002 per request` = ~$0.10/month for real-time
- CloudWatch API: `~$0.01 per 1,000 calls` = ~$5/month for real-time
- **Total: ~$6/month** (still very affordable!)

---

## ⚙️ What You Need to Modify

### In Your Components

**Before:**
```tsx
const { portfolio, loading } = useMonitoring();
// Updated every 60 seconds
```

**After:**
```tsx
const { portfolio, loading } = useMonitoring({ refreshRate: 5 });
// Updated every 5 seconds
```

### Add Refresh Rate Selector (Optional)

**Updated PortfolioMonitoring.tsx:**
```tsx
import { useState } from 'react';
import RefreshRateSelector, { RefreshRate } from '../shared/RefreshRateSelector';
import { useMonitoring } from '../hooks/useMonitoring';

export default function PortfolioMonitoring() {
  const [refreshRate, setRefreshRate] = useState<RefreshRate>(5);
  const { portfolio, loading, lastUpdated } = useMonitoring({ refreshRate });

  return (
    <section className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-3xl font-bold text-white">Portfolio</h2>
        <RefreshRateSelector selected={refreshRate} onSelect={setRefreshRate} />
      </div>

      {loading && <p className="text-white/60">Refreshing... ({refreshRate}s)</p>}
      
      {portfolio && (
        <div>
          <p className="text-xs text-white/50">Last updated: {lastUpdated}</p>
          {/* Your metrics display */}
        </div>
      )}
    </section>
  );
}
```

---

## 🔧 Lambda Optimization for Real-Time

Your Lambda function is already optimized, but here are considerations:

### No Changes Needed For:
- ✅ CloudWatch API calls (they just return the latest data point)
- ✅ Lambda timeout (60s is plenty even with concurrent requests)
- ✅ Memory allocation (512MB is fine)

### Optional Optimizations:

**1. Add Response Caching (5-second cache layer)**
```typescript
// In lambda/metrics-handler.ts
let cachedResponse: CloudWatchResponse | null = null;
let cacheTimestamp = 0;

export const metricsHandler: APIGatewayProxyHandlerV2 = async (event) => {
  const now = Date.now();
  
  // Return cached data if less than 5 seconds old
  if (cachedResponse && (now - cacheTimestamp) < 5000) {
    return {
      statusCode: 200,
      body: JSON.stringify(cachedResponse),
      headers: { 'X-Cache': 'HIT' }
    };
  }

  // Fetch fresh data
  // ... your existing code ...

  cacheTimestamp = now;
  cachedResponse = response;
  
  return {
    statusCode: 200,
    body: JSON.stringify(response),
    headers: { 'X-Cache': 'MISS' }
  };
};
```

**2. Enable Lambda Function Concurrency (Optional)**
```bash
# Allow up to 10 concurrent executions
aws lambda put-function-concurrency \
  --function-name monitoring-metrics \
  --reserved-concurrent-executions 10 \
  --region ap-south-1
```

**3. Add CloudWatch Alarms**
```bash
# Alert if Lambda errors exceed 5% over 5 minutes
aws cloudwatch put-metric-alarm \
  --alarm-name monitoring-lambda-errors \
  --alarm-description "Lambda error rate high" \
  --metric-name Errors \
  --namespace AWS/Lambda \
  --statistic Sum \
  --period 300 \
  --threshold 5 \
  --comparison-operator GreaterThanThreshold \
  --dimensions Name=FunctionName,Value=monitoring-metrics
```

---

## 📊 Real-Time Features Enabled

With 5-second refresh, you can now:

✅ **See immediate spikes** - CPU jumps from 20% to 80% → visible in 5 seconds  
✅ **Spot quick issues** - Errors jump up → catch it immediately  
✅ **Monitor deployments** - See task count changes in real-time  
✅ **Watch traffic patterns** - Request spikes appear instantly  
✅ **Track auto-scaling** - See new tasks spinning up live  

---

## 🧪 Test Real-Time Refresh

```tsx
// Test component to verify 5-second updates
import { useMonitoring } from '../hooks/useMonitoring';

export default function RefreshTest() {
  const { lastUpdated, refreshRate } = useMonitoring({ refreshRate: 5 });

  return (
    <div>
      <p>Last Updated: {lastUpdated}</p>
      <p>Refresh Rate: {refreshRate}s</p>
      <p>✅ Updates should change every 5 seconds (shows new timestamp)</p>
    </div>
  );
}
```

---

## 📈 Monitoring Lambda Performance

Check if real-time refresh is impacting Lambda:

```bash
# View average Lambda duration
aws cloudwatch get-metric-statistics \
  --namespace AWS/Lambda \
  --metric-name Duration \
  --dimensions Name=FunctionName,Value=monitoring-metrics \
  --start-time 2024-11-30T00:00:00Z \
  --end-time 2024-12-01T00:00:00Z \
  --period 300 \
  --statistics Average,Maximum \
  --region ap-south-1

# View error rate
aws cloudwatch get-metric-statistics \
  --namespace AWS/Lambda \
  --metric-name Errors \
  --dimensions Name=FunctionName,Value=monitoring-metrics \
  --start-time 2024-11-30T00:00:00Z \
  --end-time 2024-12-01T00:00:00Z \
  --period 300 \
  --statistics Sum \
  --region ap-south-1
```

**Expected results:**
- Duration: 200-500ms per call
- Errors: Should be 0 or very low (<1%)
- If duration > 60s, increase Lambda memory to 1GB

---

## ⚠️ Important Considerations

### 1. CloudWatch Metric Resolution
```
CloudWatch publishes metrics every 60 seconds.
So even with 5-second refresh, you get new data every 60 seconds.
In between, you see the same data point repeated.
This is NORMAL and EXPECTED.
```

### 2. Cost Scales Linearly
```
5s refresh = 12x more Lambda calls = ~12x higher cost
But the absolute cost is still very low (~$6/month)
```

### 3. Network Bandwidth
```
5-second polling = ~600KB/month in data transfer
(Negligible for AWS - included in free tier)
```

### 4. Browser Performance
```
Constant updates every 5s is fine for modern browsers.
No performance issues even on older devices.
```

---

## 🎯 Recommended Setup

For most use cases:

```typescript
// Default real-time (5-second refresh)
const monitoring = useMonitoring({ refreshRate: 5 });

// OR let users choose
export default function Dashboard() {
  const [refreshRate, setRefreshRate] = useState<RefreshRate>(5);
  
  return (
    <>
      <RefreshRateSelector selected={refreshRate} onSelect={setRefreshRate} />
      {/* Dashboard with live metrics */}
    </>
  );
}
```

---

## 🚀 Quick Implementation

1. **Update your component** to accept `refreshRate` from `useMonitoring`:
```tsx
const { portfolio, loading } = useMonitoring({ refreshRate: 5 });
```

2. **(Optional) Add RefreshRateSelector** to your UI:
```tsx
<RefreshRateSelector selected={refreshRate} onSelect={setRefreshRate} />
```

3. **Test it** - Metrics should update every 5 seconds
4. **Monitor costs** - Should add ~$5-6/month
5. **Celebrate** - You now have real-time monitoring! 🎉

---

## Troubleshooting

| Issue | Solution |
|-------|----------|
| "Metrics not updating" | Check Lambda logs: `aws logs tail /aws/lambda/monitoring-metrics` |
| "Lambda timing out" | Increase timeout to 60s. Increase memory to 1GB. |
| "Cost too high" | Reduce refresh rate to 10s or 30s. Or limit to only 1-2 services. |
| "Browser lagging" | Reduce update frequency or use `React.memo()` to prevent re-renders |
| "Same data showing" | This is normal! CloudWatch updates every 60s. 5s refresh fetches 12x, but data only changes every 60s. |

---

## Next Steps

✅ Update your monitoring components with 5-second refresh  
✅ Deploy the changes  
✅ Add RefreshRateSelector for user control (optional)  
✅ Monitor Lambda costs for first week  
✅ Adjust refresh rate based on your needs  

**You're now real-time monitoring! 🎉**
