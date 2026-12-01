# AWS Infrastructure Specification - Build in Another Chat

## Complete Infrastructure Details to Build

Use this document to build/recreate your AWS infrastructure. Share with another assistant or team member.

---

## PROJECT DETAILS

**Project Name:** Ajith Portfolio & StockNear Monitoring  
**Region:** ap-south-1 (Mumbai)  
**Environment:** Production  
**Purpose:** Containerized web applications with real-time monitoring dashboard

---

## SECTION 1: VPC & NETWORKING SPECIFICATION

### VPC Configuration

```
VPC Name:                    ajith-portfolio-vpc
IPv4 CIDR Block:             10.0.0.0/16
DNS Hostnames:               Enable
DNS Resolution:              Enable
Tenancy:                     Default
```

**What it means:**
- Network range: 10.0.0.0 to 10.0.255.255
- 65,536 available IP addresses
- Fully isolated private network in AWS

---

## SECTION 2: SUBNETS SPECIFICATION

### Public Subnet (for ALB & NAT Gateway)

```
Subnet Name:                 ajith-public-subnet-1a
VPC:                         ajith-portfolio-vpc
Availability Zone:           ap-south-1a
IPv4 CIDR Block:             10.0.1.0/24
Auto-assign public IP:       Enable

Purpose:
  - Internet-facing resources
  - Application Load Balancer lives here
  - NAT Gateway lives here
  - 256 IP addresses available
```

### Private Subnets (for ECS Tasks)

**Private Subnet 1:**
```
Subnet Name:                 ajith-private-subnet-1a
VPC:                         ajith-portfolio-vpc
Availability Zone:           ap-south-1a
IPv4 CIDR Block:             10.0.10.0/24
Auto-assign public IP:       Disable

Purpose:
  - ECS tasks run here
  - Protected from internet
  - Outbound via NAT Gateway
  - 256 IP addresses available
```

**Private Subnet 2:**
```
Subnet Name:                 ajith-private-subnet-1b
VPC:                         ajith-portfolio-vpc
Availability Zone:           ap-south-1b
IPv4 CIDR Block:             10.0.11.0/24
Auto-assign public IP:       Disable

Purpose:
  - ECS tasks run here (redundancy)
  - Different Availability Zone (high availability)
  - Protected from internet
  - Outbound via NAT Gateway
  - 256 IP addresses available
```

---

## SECTION 3: INTERNET & NAT GATEWAY SPECIFICATION

### Internet Gateway

```
Name:                        ajith-portfolio-igw
VPC:                         ajith-portfolio-vpc
Status:                      Attached

Purpose:
  - Allows public subnet to reach internet
  - Allows internet traffic to reach ALB
```

### NAT Gateway

```
Name:                        ajith-nat-gateway
Subnet:                      ajith-public-subnet-1a
Elastic IP:                  Allocate new

Purpose:
  - Allows private subnet outbound traffic
  - Blocks inbound from internet (secure)
  - Used by ECS tasks to:
    * Download Docker images
    * Access external APIs
    * Connect to external services
```

---

## SECTION 4: ROUTE TABLES SPECIFICATION

### Public Route Table

```
Name:                        ajith-public-rt
VPC:                         ajith-portfolio-vpc

Associated Subnets:
  - ajith-public-subnet-1a

Routes:
  1. Destination: 0.0.0.0/0
     Target: Internet Gateway (ajith-portfolio-igw)
     Meaning: All internet traffic → IGW
     
  2. Destination: 10.0.0.0/16
     Target: Local (auto-created)
     Meaning: Internal VPC traffic stays local

Purpose:
  - Directs public subnet traffic
  - 0.0.0.0/0 means "everywhere"
```

### Private Route Table

```
Name:                        ajith-private-rt
VPC:                         ajith-portfolio-vpc

Associated Subnets:
  - ajith-private-subnet-1a
  - ajith-private-subnet-1b

Routes:
  1. Destination: 0.0.0.0/0
     Target: NAT Gateway (ajith-nat-gateway)
     Meaning: All outbound → NAT (keeps private)
     
  2. Destination: 10.0.0.0/16
     Target: Local (auto-created)
     Meaning: Internal VPC traffic stays local

Purpose:
  - Directs private subnet traffic
  - Outbound goes through NAT (not direct internet)
  - Inbound from internet blocked (secure)
```

---

## SECTION 5: SECURITY GROUPS SPECIFICATION

### ALB Security Group

```
Name:                        ajith-alb-sg
VPC:                         ajith-portfolio-vpc
Description:                 Security group for Application Load Balancer

Inbound Rules:
  Rule 1:
    Type:                    HTTP
    Protocol:                TCP
    Port Range:              80
    Source:                  0.0.0.0/0  (anyone from internet)
    
  Rule 2:
    Type:                    HTTPS
    Protocol:                TCP
    Port Range:              443
    Source:                  0.0.0.0/0  (anyone from internet)

Outbound Rules:
  Rule 1:
    Type:                    All traffic
    Protocol:                All
    Port Range:              All
    Destination:             0.0.0.0/0
    (auto-added, allows ALB to reach ECS)

Purpose:
  - Controls who can send traffic TO the ALB
  - Only HTTP (80) and HTTPS (443) allowed in
  - From anywhere (0.0.0.0/0 = internet)
```

### ECS Security Group

```
Name:                        ajith-ecs-sg
VPC:                         ajith-portfolio-vpc
Description:                 Security group for ECS tasks

Inbound Rules:
  Rule 1:
    Type:                    Custom TCP
    Protocol:                TCP
    Port Range:              8000
    Source:                  ajith-alb-sg  (from ALB only!)
    
  Rule 2:
    Type:                    Custom TCP
    Protocol:                TCP
    Port Range:              8000
    Source:                  ajith-alb-sg  (health checks)

Outbound Rules:
  Rule 1:
    Type:                    All traffic
    Protocol:                All
    Port Range:              All
    Destination:             0.0.0.0/0
    (allows ECS to reach internet via NAT)

Purpose:
  - Controls who can send traffic TO ECS tasks
  - Only port 8000 allowed in
  - Only from ALB security group (not internet!)
  - ECS can reach anything outbound (via NAT)
```

---

## SECTION 6: APPLICATION LOAD BALANCER SPECIFICATION

### ALB Configuration

```
Name:                        ajith-portfolio-alb
Scheme:                      Internet-facing
IP Address Type:             IPv4
VPC:                         ajith-portfolio-vpc

Availability Zones:
  - ap-south-1a (ajith-public-subnet-1a)
  - ap-south-1b (create another public subnet OR use same)

Security Groups:
  - ajith-alb-sg

Type:                        Application Load Balancer

Purpose:
  - Accepts HTTP/HTTPS traffic (port 80, 443)
  - Routes to ECS tasks (port 8000)
  - Performs health checks every 30 seconds
  - Sends metrics to CloudWatch
  - Collects logs (optional)

After Creation:
  You'll get:
  - ALB DNS Name: ajith-portfolio-alb-[random].ap-south-1.elb.amazonaws.com
  - ARN: arn:aws:elasticloadbalancing:ap-south-1:[account]:loadbalancer/app/ajith-portfolio-alb/[id]
```

### Target Group Configuration

```
Name:                        ajith-portfolio-tg
Target Type:                 IP addresses
Protocol:                    HTTP
Port:                        8000
VPC:                         ajith-portfolio-vpc

Health Check Settings:
  Protocol:                  HTTP
  Port:                      8000
  Path:                      / (or /health)
  Interval:                  30 seconds
  Timeout:                   5 seconds
  Healthy Threshold:         2
  Unhealthy Threshold:       3

What this means:
  - Every 30 seconds, ALB pings port 8000
  - If 2 succeed → task is healthy
  - If 3 fail → task is unhealthy (replace it)
  - Tasks must respond within 5 seconds

Purpose:
  - Defines WHERE ALB sends traffic
  - ECS automatically registers tasks here
  - Health checks ensure only good tasks receive traffic
```

### ALB Listener Configuration

```
Listener 1:
  Protocol:                  HTTP
  Port:                      80
  Action:                    Forward to target group
  Target Group:              ajith-portfolio-tg

What this means:
  - Listen for HTTP requests on port 80
  - Forward all requests to target group
  - Target group routes to healthy ECS tasks on port 8000

Traffic Flow:
  Internet Request (port 80)
      ↓
  ALB (ajith-portfolio-alb)
      ↓
  Target Group (ajith-portfolio-tg)
      ↓
  ECS Tasks (port 8000)
```

---

## SECTION 7: ECS CLUSTER SPECIFICATION

### Cluster Configuration

```
Cluster Name:                ANP-IN-ECS01
Infrastructure:              Fargate
  (Serverless containers - AWS manages servers)

Launch Type:                 Fargate
  (No EC2 instances to manage)

Capacity Providers:          FARGATE (default)

Purpose:
  - Container orchestration platform
  - Runs Docker containers
  - Auto-scales tasks
  - Sends metrics to CloudWatch
  - Manages health checks
```

---

## SECTION 8: TASK DEFINITION SPECIFICATION

### Portfolio Task Definition

```
Family Name:                 portfolio-task
Requires Compatibilities:    FARGATE
Network Mode:                awsvpc
CPU:                         0.5 vCPU
  (Choices: 0.25, 0.5, 1, 2, 4)
  
Memory:                      1 GB
  (Must match CPU:
   0.25 CPU → 0.5 GB
   0.5 CPU → 1 GB or 2 GB
   1 CPU → 2-4 GB
   2 CPU → 4-8 GB
   etc.)

Operating System Family:     LINUX
CPU Architecture:            X86_64

Container Definition:
  Name:                      portfolio
  Image:                     nginx:latest
    (Replace with your image:
     [account].dkr.ecr.ap-south-1.amazonaws.com/portfolio:latest)
     
  Port Mappings:
    - Container Port:        8000
      Protocol:              tcp
      Host Port:             8000
      
  Essential:                 Yes
  
  Log Configuration:
    Log Driver:              awslogs
    Log Group:               /ecs/portfolio-task
    Log Stream Prefix:       ecs
    Region:                  ap-south-1
    
  Memory:                    1024 MB
  CPU Units:                 512 (0.5 vCPU)

Task Execution Role:
  - ecsTaskExecutionRole
  - Allows pulling images from ECR
  - Allows writing logs to CloudWatch

Task Role:
  - (Optional) If app needs AWS permissions
  - Example: S3 access, DynamoDB, etc.

What this means:
  - Template for running containers
  - Each task gets 0.5 vCPU + 1 GB memory
  - Runs nginx (replace with your app)
  - Logs go to CloudWatch
  - Cost: ~$0.03/hour per task
```

### StockNear Task Definition (Optional)

```
Family Name:                 stocknear-task
Requires Compatibilities:    FARGATE
Network Mode:                awsvpc
CPU:                         0.5 vCPU
Memory:                      1 GB

Container Definition:
  Name:                      stocknear
  Image:                     [your-image]:latest
  Port Mappings:
    - Container Port:        8000
      Protocol:              tcp

(Same as portfolio, different image)
```

---

## SECTION 9: ECS SERVICE SPECIFICATION

### Portfolio Service

```
Service Name:                ANP-IN-SVC01
Cluster:                     ANP-IN-ECS01
Task Definition:             portfolio-task:1 (latest)
Desired Count:               4
  (Run 4 tasks simultaneously for high availability)
  
Launch Type:                 FARGATE
Deployment Configuration:
  Max percent:               200%
    (During deployment, up to 200% can run)
  Min healthy percent:       100%
    (Always keep 100% (4 tasks) running)
    
Network Configuration:
  VPC:                       ajith-portfolio-vpc
  Subnets:
    - ajith-private-subnet-1a (2 tasks)
    - ajith-private-subnet-1b (2 tasks)
  Security Group:            ajith-ecs-sg
  Public IP:                 DISABLED
    (Tasks don't need public IPs)
    (ALB routes traffic to them)

Load Balancer Configuration:
  Load Balancer Type:        Application Load Balancer
  Load Balancer:             ajith-portfolio-alb
  Container Name:            portfolio
  Container Port:            8000
  Target Group:              ajith-portfolio-tg

Health Check:
  Grace Period:              60 seconds
    (Wait 60s before first health check)
  Task Placement:            Any
    (Spread across availability zones)

Auto Scaling:
  Service Auto Scaling:      (Enable optionally)
  Min Tasks:                 2
  Max Tasks:                 8
  Target CPU:                70%
  Target Memory:             80%

Purpose:
  - Maintains 4 tasks always running
  - If task crashes → auto-restart
  - If CPU high → add more tasks
  - If traffic low → remove tasks
  - Load balanced across ALB
  
Expected Result:
  - 2 tasks in ap-south-1a
  - 2 tasks in ap-south-1b
  - Each task on port 8000
  - All registered with ALB
  - Health checks passing
```

### StockNear Service (Optional)

```
Service Name:                SN-SVC01
Cluster:                     ANP-IN-ECS01
Task Definition:             stocknear-task:1
Desired Count:               2
  (Smaller service, 2 tasks)

(Same config as portfolio, different names)
```

---

## SECTION 10: IAM ROLES SPECIFICATION

### ECS Task Execution Role

```
Role Name:                   ecsTaskExecutionRole
Trust Relationship:          ECS Task
Service:                     ecs-tasks.amazonaws.com

Policies Attached:
  - AmazonECSTaskExecutionRolePolicy
    Permissions:
      ├─ ecr:GetAuthorizationToken
      ├─ ecr:BatchGetImage
      ├─ ecr:GetDownloadUrlForLayer
      ├─ logs:CreateLogStream
      ├─ logs:PutLogEvents
      └─ (allows pulling images & writing logs)

Purpose:
  - Allows ECS tasks to:
    * Pull Docker images from ECR
    * Write logs to CloudWatch
    * Access secrets (if needed)
```

### ECS Task Role (Optional)

```
Role Name:                   (optional)
Trust Relationship:          ECS Task

Purpose:
  - Allows your app to access AWS services
  - Example permissions:
    * s3:GetObject (read S3)
    * dynamodb:Query (access DynamoDB)
    * secretsmanager:GetSecretValue (access secrets)
    
(Create based on what your app needs)
```

---

## SECTION 11: CLOUDWATCH MONITORING SPECIFICATION

### Automatic Metrics Collected

**From Application Load Balancer:**
```
Namespace:                   AWS/ApplicationELB
Dimensions:                  LoadBalancer = ajith-portfolio-alb

Metrics:
  - RequestCount
    Unit:                    Count
    Statistic:               Sum
    Period:                  1 minute
    What it shows:           Requests per minute
    
  - TargetResponseTime
    Unit:                    Seconds
    Statistic:               Average
    Period:                  1 minute
    What it shows:           How long app takes to respond
    
  - HTTPCode_Target_5XX_Count
    Unit:                    Count
    Statistic:               Sum
    Period:                  1 minute
    What it shows:           5xx errors per minute
    
  - HealthyHostCount
    Unit:                    Count
    Statistic:               Average
    Period:                  1 minute
    What it shows:           Healthy tasks (4/4 is good)
```

**From ECS Service:**
```
Namespace:                   AWS/ECS
Dimensions:                  ClusterName = ANP-IN-ECS01
                             ServiceName = ANP-IN-SVC01

Metrics:
  - CPUUtilization
    Unit:                    Percent
    Statistic:               Average
    Period:                  1 minute
    What it shows:           CPU usage across all tasks
    
  - MemoryUtilization
    Unit:                    Percent
    Statistic:               Average
    Period:                  1 minute
    What it shows:           Memory usage across all tasks
```

**From NAT Gateway:**
```
Namespace:                   AWS/NatGateway
Dimension:                   NatGateway = ajith-nat-gateway

Metrics:
  - BytesOutToDestination
    Unit:                    Bytes
    Statistic:               Sum
    Period:                  1 minute
    What it shows:           Outbound data transfer
```

### CloudWatch Alarms (Optional)

```
Alarm 1 - High CPU:
  Metric:                    ECS CPUUtilization
  Threshold:                 > 80%
  Evaluation Period:         1 period (1 minute)
  Action:                    Send email / SMS / Slack

Alarm 2 - Unhealthy Tasks:
  Metric:                    ALB HealthyHostCount
  Threshold:                 < 4
  Evaluation Period:         1 period
  Action:                    Send email / SMS / Slack

Alarm 3 - High 5xx Errors:
  Metric:                    HTTPCode_Target_5XX_Count
  Threshold:                 > 10 per minute
  Evaluation Period:         1 period
  Action:                    Send email / SMS / Slack
```

---

## SECTION 12: COMPLETE DATA FLOW

```
User Browser
    ↓
Internet (HTTP request to port 80)
    ↓
Internet Gateway
    ↓
Public Subnet (10.0.1.0/24)
    ↓
ALB (ajith-portfolio-alb)
  - Security Group: ajith-alb-sg (allows port 80)
  - Receives request on port 80
  - Performs health check
  - Routes to healthy targets
    ↓
Target Group (ajith-portfolio-tg)
  - Points to ECS tasks on port 8000
  - Distributes requests across 4 tasks
    ↓
Private Subnets (10.0.10.0/24, 10.0.11.0/24)
    ↓
ECS Tasks (4 running)
  - Security Group: ajith-ecs-sg (allows port 8000 from ALB only)
  - Private IPs: 10.0.10.x, 10.0.11.x
  - Port 8000 (your app)
  - Sends logs to CloudWatch
  - Sends metrics to CloudWatch
    ↓
CloudWatch
  - Stores all metrics
  - Queryable by Lambda
    ↓
Lambda (monitoring-metrics)
  - Queries CloudWatch
  - Returns JSON data
    ↓
Your React Dashboard
  - Displays metrics
  - Updates every 5 seconds
  - Shows real AWS data
```

---

## SECTION 13: ACCESS INFORMATION

### App Access

```
Access your app via:
  http://ajith-portfolio-alb-[random].ap-south-1.elb.amazonaws.com

Health check:
  http://ajith-portfolio-alb-[random].ap-south-1.elb.amazonaws.com/health
```

### Logs Access

```
CloudWatch Logs:
  /ecs/portfolio-task
  /ecs/stocknear-task (if created)
  
Logs show:
  - Container startup
  - Application output
  - Errors & warnings
  - Request logs
```

---

## SECTION 14: COST BREAKDOWN

```
Fargate (4 tasks Portfolio + 2 tasks StockNear):
  Compute: ~$75-85/month
  
ALB:
  Fixed: $16/month
  LCU: $10/month
  Total: $26/month
  
NAT Gateway:
  Fixed: $32/month
  Data: $10/month
  Total: $42/month
  
CloudWatch:
  Metrics: $3-5/month
  Logs: $2-5/month
  Total: $5-10/month
  
Data Transfer: $5-15/month

Total Monthly: ~$150-180
```

---

## SECTION 15: RESOURCE SUMMARY TABLE

| Component | Name | Details | Purpose |
|-----------|------|---------|---------|
| **VPC** | ajith-portfolio-vpc | 10.0.0.0/16 | Network container |
| **Public Subnet** | ajith-public-subnet-1a | 10.0.1.0/24 | ALB & NAT |
| **Private Subnet 1** | ajith-private-subnet-1a | 10.0.10.0/24 | ECS tasks (AZ 1a) |
| **Private Subnet 2** | ajith-private-subnet-1b | 10.0.11.0/24 | ECS tasks (AZ 1b) |
| **IGW** | ajith-portfolio-igw | Attached | Internet access |
| **NAT** | ajith-nat-gateway | In public subnet | Outbound for private |
| **Route Table 1** | ajith-public-rt | Routes to IGW | Public traffic |
| **Route Table 2** | ajith-private-rt | Routes to NAT | Private traffic |
| **Security Group 1** | ajith-alb-sg | Port 80, 443 | ALB firewall |
| **Security Group 2** | ajith-ecs-sg | Port 8000 from ALB | ECS firewall |
| **ALB** | ajith-portfolio-alb | Fargate | Load balancer |
| **Target Group** | ajith-portfolio-tg | Port 8000 | ALB routing |
| **ECS Cluster** | ANP-IN-ECS01 | Fargate | Container platform |
| **Task Def 1** | portfolio-task | 0.5 CPU, 1 GB | Container template |
| **Task Def 2** | stocknear-task | 0.5 CPU, 1 GB | Container template |
| **Service 1** | ANP-IN-SVC01 | 4 tasks | Portfolio service |
| **Service 2** | SN-SVC01 | 2 tasks | StockNear service |
| **IAM Role** | ecsTaskExecutionRole | ECR, Logs | Task permissions |

---

## BUILD INSTRUCTIONS

**To build this infrastructure in another chat:**

1. Share this entire document
2. Ask assistant to build Section 1-12 step-by-step
3. Provide AWS Console screenshots if needed
4. Verify each section works before moving to next

**Expected build time:** 60-90 minutes

---

## AFTER INFRASTRUCTURE IS BUILT

1. ✅ Verify all resources created
2. ✅ Test ALB DNS access
3. ✅ Confirm ECS tasks running
4. ✅ Check CloudWatch metrics flowing
5. ✅ Deploy your Docker app
6. ✅ Set up Lambda monitoring
7. ✅ Connect React dashboard

**Then:** Follow AWS_LAMBDA_COMPLETE_GUIDE.md
