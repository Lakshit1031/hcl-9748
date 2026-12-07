# HRMS showcase on EC2

The stack contains the lavender React UI, Gateway, Eureka, Attendance, Payroll, and MySQL. The container build targets Java 21. Maven builds the four services from the included source. Your local IDE settings can continue using JDK 27.

## 1. Transfer the ZIP

In Windows PowerShell, using the location of your downloaded ZIP and private key:

```powershell
$keyPath = "$env:USERPROFILE\Downloads\hrms-showcase-key.pem"
scp -i $keyPath "$env:USERPROFILE\Downloads\hrms-ec2.zip" ubuntu@16.178.73.177:~/
ssh -i $keyPath ubuntu@16.178.73.177
```

Use the instance's current public IPv4 address if it changed.

## 2. Start the stack

In the Ubuntu SSH terminal:

```bash
sudo apt install -y unzip
unzip -n ~/hrms-ec2.zip -d ~
cd ~/hrms-ec2
bash setup-demo.sh
sudo docker compose config --quiet
sudo docker compose up -d --build
sudo docker compose ps
```

The script prompts for the password for the `showcase` user and generates fresh MySQL credentials in a private `.env` file. Keep it on the server. An existing `.env` is preserved. The first build downloads Maven and npm dependencies. Allow time for both applications to register with Eureka after boot.

## 3. Verify privately over SSH

Leave the stack running. Open a second PowerShell window and keep this command running:

```powershell
$keyPath = "$env:USERPROFILE\Downloads\hrms-showcase-key.pem"
ssh -i $keyPath -N -L 8088:127.0.0.1:80 ubuntu@16.178.73.177
```

Open http://localhost:8088 and sign in with `showcase` and the password you chose. Caddy protects both the dashboard and API paths. The login screen belongs to the reverse proxy. HRMS's employee lookup selects a profile.

Use the dashboard to create a fictional employee (for example ID 101, Alex Demo, Software Engineer, Java, alex@example.com, and a disposable test password). Mark one attendance day and verify its month uses the same date. Create a salary structure with basic pay 30000, HRA 10000, other allowance 5000, PF 1800 and ESI 0. Calculate payroll for that month with 22 working days, then load the history. The database begins empty and preserves data across container restarts.

If any container fails, read its output:

```bash
sudo docker compose ps -a
sudo docker compose logs --tail=80 mysql eureka attendance payroll gateway web
```

## 4. Publish the showcase over HTTPS

Use a fully qualified DNS hostname you control. Point its A record at the EC2 instance's current public IPv4 address. In the EC2 security group allow inbound TCP 80 and 443. Keep SSH restricted to your IPv4 address and keep the internal service ports private.

Edit `~/hrms-ec2/.env` on the server, replacing the two values below with your chosen hostname and the public bind address:

```dotenv
HRMS_SITE=hrms.example.com
HRMS_BIND=0.0.0.0
```

Then apply the change:

```bash
cd ~/hrms-ec2
sudo docker compose up -d web
sudo docker compose logs --tail=60 web
```

Once Caddy has obtained a trusted certificate, test the HTTPS URL in a private browser window. Confirm the sign-in prompt, employee lookup, monthly attendance, and payroll history. Share the HTTPS URL in the class group and provide the showcase credentials separately. If you stop and start EC2, verify its public address still matches DNS before sharing.

MySQL starts with fresh showcase databases. Use fictional records because the example HRMS has no employee-level authorization, and all showcase users share the same access.
