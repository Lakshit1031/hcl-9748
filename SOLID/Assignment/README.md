# SOLID Refactoring Lab

1. **SRP** separates registration validation, storage, and notification into dedicated classes, with `UserService` coordinating the calls.
2. **OCP** lets callers add shipping policies through `ShippingRule` implementations while keeping `ShippingCalculator` unchanged.
3. **LSP and ISP** keep every bird usable through the `Bird` contract, expose flight through `FlyingBird`, and give machines separate `Printer`, `Scanner`, and `Fax` contracts.
4. **DIP** makes `UserService` receive a `Notifier` through its constructor and verifies the behavior with an in-memory fake.

The exercise uses an in-memory repository that stores registered email addresses. Passwords are validated and discarded. Email delivery and machine operations are simulated, and the shipping prices are example values.

## Run the tests

Open a terminal in the `Assignment` directory with JDK 11 or later.

PowerShell

```powershell
$javaFiles = (Get-ChildItem src -Recurse -Filter *.java).FullName
javac -d out $javaFiles
java -cp out lab.LabTest
```

Bash

```bash
javac -d out $(find src -name '*.java')
java -cp out lab.LabTest
```

Expected output

```text
All four SOLID lab tasks passed.
```

## Commit history

The ZIP contains the `Assignment` folder and a portable Git bundle with one commit per task. To recover the repository and inspect its commits, run these commands from the extracted directory.

```sh
git clone -b main SOLID_Refactoring_Lab.bundle solid-lab
git -C solid-lab log --oneline --reverse
```
