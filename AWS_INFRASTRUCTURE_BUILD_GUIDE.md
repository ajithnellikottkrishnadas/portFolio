# Complete AWS Infrastructure Build Guide - Production Ready

## Overview: What You'll Build

```
Production Infrastructure:
│
├─ VPC (Virtual Private Cloud)
│  └─ Networking foundation
│
├─ Subnets (Public & Private)
│  ├─ Public: Internet-facing
│  └─ Private: Protected
│
├─ Internet Gateway
│  └─ Allows internet access
│
├─ NAT Gateway
│  └─ Outbound internet for private subnets
│
├─ Security Groups (Firewalls)
│  ├─ ALB Security Group
│  └─ ECS Security Group
│
├─ Application Load Balancer (ALB)
│  └─ Routes traffic to ECS
│
├─ ECS Cluster (Container Orchestration)
│  ├─ Cluster: ANP-IN-ECS01
│  │
│  ├─ Service 1: ANP-IN-SVC01 (Portfolio)
│  │  └─ 4 Tasks running
│  │
│  └─ Service 2: SN-SVC01 (StockNear)
│     └─ 2 Tasks running
│
├─ CloudWatch (Monitoring)
│  ├─ Metrics collection
│  ├─ Alarms
│  └─ Logs
│
└─ Lambda (Monitoring Lambda)
   └─ Queries CloudWatch
```

---

# SECTION 1: VPC & Networking Setup

## Why VPC?
VPC = Virtual Private Cloud. It's your private network in AWS where all your resources live.

```
VPC Benefits:
├─ Isolates your infrastructure
├─ Full control over network
├─ Security (firewalls, private subnets)
├─ Scales as you grow
└─ Multi-region capable
```

## Step 1.1: Create VPC

**AWS Console:**
```
1. Go to: VPC → VPCs
2. Click: Create VPC
```

**Form:**
```
Name tag:            ajith-portfolio-vpc
IPv4 CIDR block:     10.0.0.0/16
   ↓
   This means:
   - Network range: 10.0.0.0 to 10.0.255.255
   - 65,536 available IP addresses
   
DNS hostnames:       Enable
DNS resolution:      Enable
Tenancy:             Default

Click: Create VPC
```

**Result:**
```
✓ VPC created: ajith-portfolio-vpc
✓ CIDR: 10.0.0.0/16
✓ State: Available
```

## Step 1.2: Create Internet Gateway

**Purpose:** Allows your VPC to connect to the internet

**AWS Console:**
```
1. Go to: VPC → Internet Gateways
2. Click: Create internet gateway
```

**Form:**
```
Name tag: ajith-portfolio-igw
Click: Create internet gateway
```

**Attach to VPC:**
```
1. After creation, see: "Attach to VPC" button
2. Click it
3. Select VPC: ajith-portfolio-vpc
4. Click: Attach internet gateway
```

**Result:**
```
✓ Internet Gateway created
✓ State: Attached
✓ Your VPC can now reach internet
```

## Step 1.3: Create Subnets

**Why Subnets?**
```
Subnets = Segments of your VPC
├─ Public Subnet: Connected to internet
│  └─ ALB, NAT Gateway live here
├─ Private Subnet 1: Protected, no direct internet
│  └─ ECS tasks run here
└─ Private Subnet 2: Different Availability Zone
   └─ Backup ECS tasks run here (redundancy)
```

### Create Public Subnet

```
AWS Console:
  1. Go to: VPC → Subnets
  2. Click: Create subnet
```

**Form:**
```
VPC ID:                      ajith-portfolio-vpc
Subnet name:                 ajith-public-subnet-1a
Availability Zone:           ap-south-1a
IPv4 CIDR block:             10.0.1.0/24
   ↓
   This means:
   - 256 IP addresses (10.0.1.0 to 10.0.1.255)
   - Within the VPC's 10.0.0.0/16 range

Click: Create subnet
```

### Create Private Subnets (2)

**Private Subnet 1:**
```
VPC ID:                      ajith-portfolio-vpc
Subnet name:                 ajith-private-subnet-1a
Availability Zone:           ap-south-1a
IPv4 CIDR block:             10.0.10.0/24

Click: Create subnet
```

**Private Subnet 2:**
```
VPC ID:                      ajith-portfolio-vpc
Subnet name:                 ajith-private-subnet-1b
Availability Zone:           ap-south-1b
IPv4 CIDR block:             10.0.11.0/24

Click: Create subnet
```

**Result:**
```
✓ 3 Subnets created:
  1. Public: 10.0.1.0/24 (ap-south-1a)
  2. Private: 10.0.10.0/24 (ap-south-1a)
  3. Private: 10.0.11.0/24 (ap-south-1b)
```

## Step 1.4: Create NAT Gateway

**Why NAT Gateway?**
```
Your ECS tasks (in private subnets) need to:
├─ Download Docker images
├─ Access external APIs
├─ But shouldn't be exposed to internet

NAT = Network Address Translation
└─ Allows outbound traffic from private → internet
   └─ But blocks inbound (safe!)
```

**AWS Console:**
```
1. Go to: VPC → NAT Gateways
2. Click: Create NAT gateway
```

**Form:**
```
Name:                 ajith-nat-gateway
Subnet:              ajith-public-subnet-1a
   ↓
   Must be in public subnet
   (NAT needs internet access)

Elastic IP:          Allocate Elastic IP
   ↓
   Creates a static IP for NAT

Click: Create NAT gateway
```

**Wait:**
```
State changes:
  Creating → Available (1-2 minutes)
```

**Result:**
```
✓ NAT Gateway created
✓ State: Available
✓ Private subnets can now access internet
```

## Step 1.5: Create Route Tables

**Why Route Tables?**
```
Route Table = "Traffic directions"
├─ Tells traffic where to go
├─ Public subnet traffic → Internet Gateway
└─ Private subnet traffic → NAT Gateway
```

### Create Public Route Table

```
AWS Console:
  1. Go to: VPC → Route Tables
  2. Click: Create route table
```

**Form:**
```
Name:          ajith-public-rt
VPC:           ajith-portfolio-vpc

Click: Create route table
```

**Add Route (to Internet):**
```
1. Click the route table you created
2. Click: Routes tab
3. Click: Edit routes
4. Click: Add route
```

**Route details:**
```
Destination:       0.0.0.0/0
   ↓
   Means: All internet traffic
   
Target:            Internet Gateway → ajith-portfolio-igw

Click: Save routes
```

**Associate with Public Subnet:**
```
1. Click: Subnet associations tab
2. Click: Edit subnet associations
3. Select: ajith-public-subnet-1a
4. Click: Save associations
```

### Create Private Route Table

```
AWS Console:
  1. Go to: VPC → Route Tables
  2. Click: Create route table
```

**Form:**
```
Name:          ajith-private-rt
VPC:           ajith-portfolio-vpc

Click: Create route table
```

**Add Route (to NAT):**
```
1. Click the route table you created
2. Click: Routes tab
3. Click: Edit routes
4. Click: Add route
```

**Route details:**
```
Destination:       0.0.0.0/0
Target:            NAT Gateway → ajith-nat-gateway

Click: Save routes
```

**Associate with Private Subnets:**
```
1. Click: Subnet associations tab
2. Click: Edit subnet associations
3. Select: 
   ✓ ajith-private-subnet-1a
   ✓ ajith-private-subnet-1b
4. Click: Save associations
```

**Result:**
```
✓ Public traffic → Internet Gateway
✓ Private traffic → NAT Gateway (outbound only)
✓ Network is isolated & secure
```

---

# SECTION 2: Security Groups (Firewalls)

## Why Security Groups?

```
Security Group = Firewall rules
├─ Inbound rules (what traffic IN is allowed)
└─ Outbound rules (what traffic OUT is allowed)
```

## Step 2.1: Create ALB Security Group

**Purpose:** Controls who can send traffic TO the ALB

```
AWS Console:
  1. Go to: EC2 → Security Groups
  2. Click: Create security group
```

**Form:**
```
Name:               ajith-alb-sg
Description:        Security group for Application Load Balancer
VPC:                ajith-portfolio-vpc

Click: Create security group
```

**Add Inbound Rules:**

```
Rule 1 - Allow HTTP from internet:
  Type:             HTTP
  Protocol:         TCP
  Port range:       80
  Source:           0.0.0.0/0  (anyone from internet)
  
Rule 2 - Allow HTTPS from internet:
  Type:             HTTPS
  Protocol:         TCP
  Port range:       443
  Source:           0.0.0.0/0  (anyone from internet)

Click: Save rules
```

**Result:**
```
Inbound rules:
  ✓ HTTP (80) from 0.0.0.0/0
  ✓ HTTPS (443) from 0.0.0.0/0
  
Outbound rules:
  ✓ All traffic (auto-added)
```

## Step 2.2: Create ECS Security Group

**Purpose:** Controls who can send traffic TO ECS tasks

```
AWS Console:
  1. Go to: EC2 → Security Groups
  2. Click: Create security group
```

**Form:**
```
Name:               ajith-ecs-sg
Description:        Security group for ECS tasks
VPC:                ajith-portfolio-vpc

Click: Create security group
```

**Add Inbound Rules:**

```
Rule 1 - Allow from ALB:
  Type:             Custom TCP
  Protocol:         TCP
  Port range:       8000  (your app port)
  Source:           Select ajith-alb-sg
     ↓
     Only ALB can send traffic to ECS
     
Rule 2 - Allow health checks from ALB:
  Type:             TCP
  Protocol:         TCP
  Port range:       8000
  Source:           Select ajith-alb-sg

Click: Save rules
```

**Result:**
```
Inbound rules:
  ✓ Port 8000 from ajith-alb-sg
  
Outbound rules:
  ✓ All traffic (auto-added)
  
This means:
  - Only ALB can reach ECS
  - ECS can reach anything outbound (via NAT)
  - Private subnet is protected
```

---

# SECTION 3: Application Load Balancer (ALB)

## Why ALB?

```
ALB = Distributes traffic to your ECS tasks
├─ Accepts traffic on port 80/443
├─ Routes to ECS tasks on port 8000
├─ Performs health checks
├─ Auto-scales with your app
└─ Collects metrics for monitoring
```

## Step 3.1: Create Load Balancer

```
AWS Console:
  1. Go to: EC2 → Load Balancers
  2. Click: Create load balancer
  3. Select: Application Load Balancer
  4. Click: Create
```

**Basic configuration:**
```
Load balancer name:         ajith-portfolio-alb
Scheme:                     Internet-facing
IP address type:            IPv4

Click: Next
```

**Network mapping:**
```
VPC:                        ajith-portfolio-vpc

Availability Zones:         Select:
  ✓ ap-south-1a (ajith-public-subnet-1a)
  ✓ ap-south-1b (create another public subnet first)

Click: Next
```

**Security groups:**
```
Remove: default
Select: ajith-alb-sg

Click: Next
```

**Listener and routing:**
```
Listener 1:
  Protocol:                 HTTP
  Port:                     80
  Forward to:               Create target group (see Step 3.2)

Click: Create target group
```

---

## Step 3.2: Create Target Group

**Purpose:** Defines WHERE the ALB sends traffic (to ECS tasks)

```
In the target group creation popup:
```

**Basic configuration:**
```
Target type:                IP addresses
   (ECS Fargate uses IP addresses)
   
Target group name:          ajith-portfolio-tg
Protocol:                   HTTP
Port:                       8000
   (your app listens on 8000)
   
VPC:                        ajith-portfolio-vpc

Click: Next
```

**Register targets:**
```
Leave empty for now
(ECS will register tasks automatically)

Click: Create target group
```

**Health check settings:**
```
In target group → Health checks tab:

Health check path:          /health or /
Interval:                   30 seconds
Timeout:                    5 seconds
Healthy threshold:          2
Unhealthy threshold:        3

This means:
  - ALB pings /health every 30s
  - If 2 succeed → task is healthy
  - If 3 fail → task is unhealthy (replace it)

Click: Save
```

**Result:**
```
✓ ALB created: ajith-portfolio-alb
  - DNS name: ajith-portfolio-alb-123456.ap-south-1.elb.amazonaws.com
  - Listeners: HTTP:80
  - Target group: ajith-portfolio-tg (port 8000)
  
Your apps will be accessible at:
  http://[ALB DNS name]
```

---

# SECTION 4: ECS Cluster & Services

## What is ECS?

```
ECS = Elastic Container Service
├─ Runs Docker containers
├─ Manages scaling
├─ Handles health checks
├─ Updates containers automatically
└─ Sends metrics to CloudWatch
```

## Step 4.1: Create ECS Cluster

```
AWS Console:
  1. Go to: ECS → Clusters
  2. Click: Create cluster
```

**Cluster configuration:**
```
Cluster name:               ANP-IN-ECS01
Infrastructure:             Fargate
   (Serverless containers - no EC2 to manage)

Click: Create
```

**Result:**
```
✓ Cluster created: ANP-IN-ECS01
✓ Ready for services and tasks
```

## Step 4.2: Create Task Definition

**Purpose:** Template for running containers

```
AWS Console:
  1. Go to: ECS → Task Definitions
  2. Click: Create new task definition
  3. Select: Fargate
```

**Task definition settings:**
```
Family name:                portfolio-task
Network mode:               awsvpc
   (Uses VPC networking)
   
Requires compatibilities:   FARGATE
CPU:                        0.5 vCPU
   (256 available: 0.25, 0.5, 1, 2, 4)
   
Memory:                     1 GB
   (512 MB, 1 GB, 2 GB, 3 GB, 4 GB, 5 GB, 6 GB, 7 GB, 8 GB)

This means:
  - Each container gets 0.5 CPU + 1 GB memory
  - Cost: ~$0.03/hour per task

Click: Next
```

**Container definition:**
```
Name:                       portfolio
Image URI:                  nginx:latest
   (Use nginx for testing, replace with your image)
   
Port mappings:
  Container port:           8000
  Protocol:                 tcp
  Host port:                8000

Click: Create
```

**Result:**
```
✓ Task Definition created: portfolio-task
✓ Ready to launch tasks
```

## Step 4.3: Create ECS Service (Portfolio)

**Purpose:** Maintains running tasks (keeps 4 running 24/7)

```
AWS Console:
  1. Go to: ECS → Clusters → ANP-IN-ECS01
  2. Click: Create service
```

**Deployment configuration:**
```
Launch type:                FARGATE
Task definition:            portfolio-task
Cluster:                    ANP-IN-ECS01
Service name:               ANP-IN-SVC01
Desired count:              4
   (Run 4 tasks simultaneously)

Click: Next
```

**Network configuration:**
```
VPC:                        ajith-portfolio-vpc
Subnets:                    
  ✓ ajith-private-subnet-1a
  ✓ ajith-private-subnet-1b
  
Security group:             ajith-ecs-sg

Public IP:                  DISABLED
   (Tasks don't need public IPs)
   (ALB routes traffic to them)

Click: Next
```

**Load balancing:**
```
Load balancer type:         Application Load Balancer
Load balancer:              ajith-portfolio-alb
Container:                  portfolio:8000
Target group:               ajith-portfolio-tg

Click: Next
```

**Auto Scaling (optional now):**
```
Service auto scaling:       DO NOT ENABLE YET
   (Can add later when stabilized)

Click: Create service
```

**Result:**
```
✓ Service created: ANP-IN-SVC01
✓ Launching 4 tasks
  - 2 tasks in ap-south-1a
  - 2 tasks in ap-south-1b
✓ ALB health checks starting
✓ Metrics flowing to CloudWatch
```

**Monitor task startup:**
```
1. Go to: ECS → Clusters → ANP-IN-ECS01
2. Click: Services → ANP-IN-SVC01
3. Watch "Tasks" tab
4. Status changes:
   PROVISIONING (1-2 min)
      ↓
   PENDING (pulling image)
      ↓
   ACTIVATING (starting app)
      ↓
   RUNNING (ready!)

Each task takes ~2-3 minutes to start
```

## Step 4.4: Create StockNear Service (Optional, Similar)

```
Repeat Step 4.3 with:
  Task definition:          stocknear-task
  Service name:             SN-SVC01
  Desired count:            2
  
(Smaller service with 2 tasks)
```

---

# SECTION 5: CloudWatch Monitoring

## What CloudWatch Collects

```
Automatic metrics:
├─ From ALB:
│  ├─ RequestCount (requests/minute)
│  ├─ TargetResponseTime (latency)
│  └─ HTTPCode_Target_5XX_Count (errors)
│
├─ From ECS:
│  ├─ CPUUtilization (%)
│  └─ MemoryUtilization (%)
│
└─ From NAT:
   └─ BytesOutToDestination (MB/s)
```

## Step 5.1: Verify Metrics in CloudWatch

```
AWS Console:
  1. Go to: CloudWatch → Metrics
  2. Browse:
     ├─ ApplicationELB
     │  └─ app/ajith-portfolio-alb/[id]
     │     ├─ RequestCount (should be increasing)
     │     ├─ TargetResponseTime
     │     └─ HTTPCode_Target_5XX_Count
     │
     └─ ECS
        └─ Service metrics
           ├─ CPUUtilization (should show CPU usage)
           └─ MemoryUtilization
```

**Success indicators:**
```
✓ RequestCount increasing
✓ TargetResponseTime showing values
✓ CPU/Memory showing usage
✓ No 5xx errors (or very few)
```

## Step 5.2: Create CloudWatch Alarms (Optional)

```
AWS Console:
  1. Go to: CloudWatch → Alarms
  2. Click: Create alarm
```

**Example: High CPU Alarm**
```
Metric:                     ECS CPUUtilization
Statistic:                  Average
Period:                     5 minutes
Threshold:                  80%
Comparison:                 Greater than or equal

Action:
  When alarm triggers:
  - Send email notification
  - Or trigger Lambda
  - Or scale up ECS

This means:
  If average CPU > 80% for 5 min → Alert!
```

---

# SECTION 6: IAM Roles & Permissions

## Why IAM Roles?

```
Each component needs permissions:
├─ ECS tasks need to:
│  └─ Pull images from ECR
│  └─ Write logs to CloudWatch
│  └─ Access secrets (if needed)
│
├─ ALB needs to:
│  └─ Check task health
│  └─ Route traffic
│
└─ Lambda needs to:
   └─ Read CloudWatch metrics
   └─ Query cost data
```

## Step 6.1: Create ECS Task Execution Role

```
AWS Console:
  1. Go to: IAM → Roles
  2. Click: Create role
```

**Trust relationship:**
```
Trusted entity type:        AWS service
Service:                    ECS Task Execution Role

Click: Next
```

**Permissions:**
```
Search: AmazonECSTaskExecutionRolePolicy
Select:
  ✓ AmazonECSTaskExecutionRolePolicy
  
This policy allows:
  - Pull Docker images from ECR
  - Write logs to CloudWatch
  - Access ECR credentials

Click: Next → Create role
```

**Result:**
```
✓ Role: ecsTaskExecutionRole
✓ Assigned to ECS Task Definition
✓ Tasks can now pull images & write logs
```

## Step 6.2: Assign Role to Task Definition

```
AWS Console:
  1. Go to: ECS → Task Definitions
  2. Click: portfolio-task (your task)
  3. Click: Create new revision (version)
  4. Find: "Task Execution Role ARN"
  5. Select: ecsTaskExecutionRole
  6. Click: Register
```

---

# SECTION 7: Connecting Everything

## Complete Data Flow

```
User Request
    ↓
Internet
    ↓
ALB (ajith-portfolio-alb)
  - Public IP: 54.xxx.xxx.xxx
  - DNS: ajith-portfolio-alb-123.ap-south-1.elb.amazonaws.com
  - Security Group: ajith-alb-sg (allows port 80, 443)
    ↓
  Routes to Target Group (ajith-portfolio-tg)
    ↓
ECS Service (ANP-IN-SVC01)
  - Running 4 tasks
  - Health checks every 30s
  - Metrics → CloudWatch
    ↓
Task 1, 2, 3, 4 (nginx/your app)
  - Port 8000
  - Private IPs: 10.0.10.x, 10.0.11.x
  - Security Group: ajith-ecs-sg (allows only from ALB)
  - Logs → CloudWatch
  - Metrics → CloudWatch
    ↓
CloudWatch
  - Collects all metrics
  - Available for monitoring
  - Queryable by Lambda
    ↓
Lambda (monitoring-metrics)
  - Queries CloudWatch
  - Returns JSON
    ↓
Your React Dashboard
  - Displays real metrics
  - Charts & graphs
  - Real-time updates
```

---

# SECTION 8: Access Your App

## DNS Name

```
Your ALB provides a DNS name:
  ajith-portfolio-alb-[random].ap-south-1.elb.amazonaws.com

Your app is accessible at:
  http://ajith-portfolio-alb-[random].ap-south-1.elb.amazonaws.com

Health check:
  http://ajith-portfolio-alb-[random].ap-south-1.elb.amazonaws.com/health
```

## Add Custom Domain (Optional)

```
1. Register domain (Route53 or external)
2. Go to: Route53 → Hosted Zones
3. Create record:
   Name:    www.yourdomain.com
   Type:    A
   Alias:   ajith-portfolio-alb-[ALB DNS]
   
4. Update ALB listener (HTTP/HTTPS with SSL certificate)
```

---

# SECTION 9: Scaling Configuration

## Auto Scaling (Optional)

```
AWS Console:
  1. Go to: ECS → Clusters → ANP-IN-ECS01
  2. Click: Services → ANP-IN-SVC01
  3. Click: Auto Scaling tab
  4. Enable Service Auto Scaling
```

**Scale up policy:**
```
When:       CPU > 70%
Action:     Add 1 task (up to max 8)
Cooldown:   5 minutes

Result:
  Peak traffic → More tasks start
  CPU stays around 70%
  Cost increases temporarily
```

**Scale down policy:**
```
When:       CPU < 30%
Action:     Remove 1 task (down to min 2)
Cooldown:   5 minutes

Result:
  Low traffic → Fewer tasks
  Save costs
```

---

# SECTION 10: Cost Estimation

## Approximate Monthly Costs

```
Fargate (4 tasks × 0.5 vCPU, 1 GB):
  Price: $0.03 per vCPU-hour + $0.004 per GB-hour
  
  Per task per hour:
    0.5 vCPU × $0.03 = $0.015
    1 GB × $0.004 = $0.004
    Total per task/hour = $0.019
    
  4 tasks × 24 hours × 30 days × $0.019 = $54.72

ALB:
  Fixed: $16/month
  LCU charge: ~$10/month
  Total: ~$26

NAT Gateway:
  Fixed: $32/month
  Data processing: ~$10/month
  Total: ~$42

Data transfer:
  Outbound internet: ~$5-20/month
  Within AWS: Free

CloudWatch:
  Metrics: ~$0.30/metric/month (auto-generated)
  Logs: ~$0.50/GB ingested

Total Monthly: ~$130-180
  (For portfolio + stocknear combined)
```

---

# VERIFICATION CHECKLIST

## Infrastructure Build Complete

```
VPC & Networking:
  ✓ VPC created (10.0.0.0/16)
  ✓ 1 Public subnet (10.0.1.0/24)
  ✓ 2 Private subnets (10.0.10.0/24, 10.0.11.0/24)
  ✓ Internet Gateway attached
  ✓ NAT Gateway created
  ✓ Route tables configured
  
Security:
  ✓ ALB Security Group (allows 80, 443)
  ✓ ECS Security Group (allows 8000 from ALB)
  
Load Balancing:
  ✓ ALB created (ajith-portfolio-alb)
  ✓ Target group created (ajith-portfolio-tg)
  ✓ Health checks configured
  
Containers:
  ✓ ECS Cluster created (ANP-IN-ECS01)
  ✓ Task Definition created (portfolio-task)
  ✓ Service created (ANP-IN-SVC01)
  ✓ 4 tasks running
  
Monitoring:
  ✓ CloudWatch collecting metrics
  ✓ ALB metrics visible
  ✓ ECS metrics visible
  ✓ CloudWatch alarms set (optional)
  
Access:
  ✓ App accessible via ALB DNS
  ✓ Health checks passing
  ✓ Logs in CloudWatch
  ✓ Metrics flowing to CloudWatch
```

---

# SECTION 11: Troubleshooting

## Tasks Not Starting

```
Symptom: Tasks stuck in PENDING

Check:
  1. ECS → Cluster → Services → ANP-IN-SVC01
  2. Click: Tasks tab
  3. Click failing task
  4. See: "Task failed to start" message
  
Common causes:
  - Image not found in ECR
  - Insufficient memory/CPU
  - Security group blocking traffic
  - IAM role missing permissions
  
Solution:
  - Check ECR image exists and is correct
  - Increase CPU/memory in task definition
  - Verify security group rules
  - Verify task execution role attached
```

## ALB Health Checks Failing

```
Symptom: Target shows "Unhealthy"

Check:
  1. EC2 → Target Groups → ajith-portfolio-tg
  2. Click: Targets tab
  3. See: Unhealthy targets
  
Common causes:
  - App not listening on port 8000
  - App takes >5 seconds to start
  - Health check path wrong
  - Security group blocking port 8000
  
Solution:
  - Verify app listens on 8000
  - Increase health check timeout to 10 seconds
  - Verify health check path exists
  - Verify security group allows 8000 from ALB
```

## No Metrics in CloudWatch

```
Symptom: CloudWatch shows no data

Check:
  1. CloudWatch → Metrics
  2. Browse to: ECS → Service metrics
  3. No metrics showing
  
Common causes:
  - Tasks just started (wait 2 minutes)
  - Service has no running tasks
  - IAM permissions missing
  
Solution:
  - Wait 2-3 minutes for first metrics
  - Verify tasks are RUNNING in ECS
  - Refresh CloudWatch
  - Check service logs for errors
```

---

# SECTION 12: Next Steps

## After Infrastructure is Built

1. **Deploy Your App**
   ```
   Build Docker image
   Push to ECR
   Update task definition with image URL
   Deploy new revision
   ```

2. **Set Up Custom Domain**
   ```
   Register domain in Route53
   Create DNS record pointing to ALB
   Configure SSL/HTTPS
   ```

3. **Configure Monitoring Lambda**
   ```
   Create Lambda function (Part 3 of Lambda guide)
   Grant CloudWatch permissions
   Enable Function URL
   Connect dashboard
   ```

4. **Set Up Alerts**
   ```
   CloudWatch alarms for:
   - High CPU (>80%)
   - High memory (>85%)
   - 5xx errors (>10/minute)
   - Unhealthy targets (<4/4)
   
   Send to: Email, SNS, Slack
   ```

5. **Enable Auto Scaling**
   ```
   Scale up at 70% CPU
   Scale down at 30% CPU
   Min 2 tasks, Max 8 tasks
   ```

---

# Quick Reference: Resource Names

```
VPC:                 ajith-portfolio-vpc (10.0.0.0/16)
├─ Public Subnet:    ajith-public-subnet-1a (10.0.1.0/24)
├─ Private Subnet 1: ajith-private-subnet-1a (10.0.10.0/24)
└─ Private Subnet 2: ajith-private-subnet-1b (10.0.11.0/24)

IGW:                 ajith-portfolio-igw
NAT:                 ajith-nat-gateway

Security Groups:
├─ ALB:              ajith-alb-sg
└─ ECS:              ajith-ecs-sg

Load Balancing:
├─ ALB:              ajith-portfolio-alb
└─ Target Group:     ajith-portfolio-tg

Containers:
├─ Cluster:          ANP-IN-ECS01
├─ Task Def:         portfolio-task
├─ Service:          ANP-IN-SVC01 (4 tasks)
└─ Service:          SN-SVC01 (2 tasks, optional)

IAM:
└─ Execution Role:   ecsTaskExecutionRole

Monitoring:
├─ CloudWatch:       All metrics auto-collected
└─ Alarms:           (custom, optional)
```

---

# Total Build Time

```
VPC & Networking:          15 minutes
Security Groups:           5 minutes
ALB:                       10 minutes
Task Definition:           5 minutes
ECS Cluster & Service:     20 minutes (includes startup)
Verification:              5 minutes
─────────────────────────────────
Total:                     60 minutes (1 hour)
```

---

**Your AWS infrastructure is now production-ready and monitored!** 🚀

Next: Deploy your app → Configure Lambda → Connect Dashboard
