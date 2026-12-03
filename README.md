# Portfolio & Live Infrastructure Monitoring

Personal portfolio at [ajithnellikott.in](https://ajithnellikott.in), deployed on AWS with containers, a load balancer, CI/CD, and a serverless monitoring service that tracks the site's own health.

![Architecture](docs/architecture.png)

[Interactive architecture diagram](https://ajithnellikott.in) · [Roadmap](docs/ROADMAP.md)

## Infrastructure (live)

| Layer | Service | Configuration |
|---|---|---|
| DNS | Route 53 | Public hosted zone, alias records to the ALB |
| TLS | ACM | Public certificate, DNS validation, renews automatically |
| Edge | Application Load Balancer | Internet-facing, HTTP→HTTPS redirect, HTTPS 443 |
| Compute | ECS Fargate | 2 nginx tasks across two AZs, rolling deploys, circuit breaker with rollback |
| Scaling | ECS Service Auto Scaling | Target tracking on CPU, [MIN]–[MAX] tasks |
| Network | VPC 10.0.0.0/16 | Public and private subnets in two AZs, NAT gateway in zone A |
| Registry | ECR | Immutable tags, scan on push, keep last 10 images |
| Security | Security groups | ALB open on 80/443; ECS tasks reachable only from the ALB on 8080 |
| Identity | IAM | GitHub Actions uses OIDC with temporary credentials, no stored keys |
| Cost | AWS Budgets | $100/month limit with email alerts |
| Logs | CloudWatch Logs | Container logs, 1-month retention |

## CI/CD

Push to `main` → GitHub Actions authenticates to AWS with OIDC → builds the image → pushes to ECR with the commit SHA as the tag → updates the ECS service → waits for stability.

## Live monitoring

The site includes a monitoring dashboard (desktop, 1024px and wider) that calls an AWS Lambda Function URL every 60 seconds.

- **Lambda** reads ALB, ECS, and NAT metrics from CloudWatch, ECS service status, ACM certificate expiry, and AWS Budgets spend.
- **Caching:** responses are cached for about 60 seconds to limit AWS API calls.
- **Security:** auth type NONE, CORS limited to the live site origin, and a least-privilege IAM role with read-only permissions plus log writes.
- **Isolation:** the function runs outside the VPC, so monitoring doesn't depend on the containers it observes.

## Repository contents

- `src/`: React and Three.js frontend
- `lambda/monitoring/`: monitoring Lambda
- `.github/workflows/deploy.yml`: build and deploy pipeline
- `docs/`: architecture diagram and roadmap

## Roadmap

- Monitoring for [StockNear](https://…), a web application in development, once its backend is ready
- Cache layer and historical metrics storage (see [ROADMAP.md](docs/ROADMAP.md))
- Infrastructure as code with Terraform
