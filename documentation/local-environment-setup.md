# Local OrangeHRM with XAMPP

Use this instance for university recruitment testing. Each group member can set up a separate local database and test account.

## Versions and prerequisites

| Component | Observed on this Fedora host | OrangeHRM requirement |
| --- | --- | --- |
| XAMPP Apache | 2.4.58 | Apache 2.2 or later |
| XAMPP PHP | 8.0.30, 512 MB PHP memory limit | PHP 7.4–8.5 for 5.9.1 |
| XAMPP MariaDB | 10.4.32 client, running server responded to ping | MariaDB 5.5–12.0 or MySQL 5.5–9.4 |
| Resources | 15 GiB RAM, 2.3 GiB available at inspection, 314 GiB free disk | The package occupies approximately 86 MiB unpacked before database creation |

Use the packaged **OrangeHRM Starter 5.9.1** ZIP, which includes built frontend assets and PHP vendor dependencies. Its Composer manifest requires PDO, cURL, JSON, mbstring, ZIP, DOM, XML, SimpleXML, GD, LDAP, and OpenSSL. The installer also checks the PDO MySQL driver and checks libxml and Intl. XAMPP's PHP CLI lists all of those modules. The web installer's System Check confirms availability under Apache. [5.9.1 release](https://github.com/orangehrm/orangehrm/releases/tag/v5.9.1) · [Packaged ZIP and published SHA-256](https://github.com/orangehrm/orangehrm/releases/expanded_assets/v5.9.1) · [OrangeHRM installation guide](https://starterhelp.orangehrm.com/hc/en-us/articles/5295915003666-OrangeHRM-Starter-Installation-Guide)

## Deploy to the existing XAMPP server

Apache listens on 80 and 443 and MariaDB listens on 3306 on this machine. The document root is `/opt/lampp/htdocs` and Apache's worker user and group are configured as `daemon`. `AllowOverride All` is enabled for the document root. Keep the existing TestLink path and database.

On the inspected host, the verified archive is already extracted under `/tmp/orangehrm-5.9.1.lIPTEn/orangehrm-5.9.1`. On another host, download and check the release in a temporary directory first:

```bash
orangehrm_download=$(mktemp -d)
curl --fail --location \
  https://github.com/orangehrm/orangehrm/releases/download/v5.9.1/orangehrm-5.9.1.zip \
  --output "$orangehrm_download/orangehrm-5.9.1.zip"
printf 'f5e681727f2a8011eaf189c495f7007f06be3fa1629deb82cdee4076e8a01dc5  %s\n' \
  "$orangehrm_download/orangehrm-5.9.1.zip" | sha256sum --check
unzip "$orangehrm_download/orangehrm-5.9.1.zip" -d "$orangehrm_download"
```

Continue only after the checksum prints `OK`. Run this deployment block from your own terminal and enter your sudo password there. Set the first line to your extracted directory if it differs. The block stops if the destination already exists. It adds loopback-only access before publishing the directory, preserves the packaged rewrite rules, and grants write access to Apache only for the four directories the installer checks. No Apache restart is needed.

```bash
orangehrm_package=/tmp/orangehrm-5.9.1.lIPTEn/orangehrm-5.9.1
sudo bash -s -- "$orangehrm_package" <<'DEPLOY'
set -euo pipefail
source_dir=$1
destination=/opt/lampp/htdocs/orangehrm
test -f "$source_dir/src/vendor/autoload.php"
if [ -e "$destination" ] || [ -L "$destination" ]; then
  printf 'Destination already exists: %s\n' "$destination" >&2
  exit 1
fi
staging=$(mktemp -d /opt/lampp/.orangehrm-deploy.XXXXXX)
cp -a "$source_dir/." "$staging/"
chown -R root:root "$staging"
chmod 0755 "$staging"
for folder in lib/confs lib/confs/cryptokeys src/cache src/log; do
  chown root:daemon "$staging/$folder"
  chmod 0770 "$staging/$folder"
done
cat >> "$staging/.htaccess" <<'APACHE'

<If "! -R '127.0.0.0/8' && ! -R '::1/128'">
    Require all denied
</If>
APACHE
mv -T --no-clobber "$staging" "$destination"
test ! -e "$staging"
DEPLOY
```

Keep the loopback rule in place. From a LAN address the OrangeHRM path should return HTTP 403. Check the LAN address only from your own machine or another authorized machine.

## Create the database and finish the wizard

1. Open the XAMPP MariaDB client with an existing database administrator account. Run the SQL inside the client. Substitute a strong password for the placeholder in your own terminal. The client history is disabled here. If either name already exists, stop and choose a new database and account name rather than reusing them.

   ```bash
   MYSQL_HISTFILE=/dev/null /opt/lampp/bin/mysql --protocol=SOCKET \
     --socket=/opt/lampp/var/mysql/mysql.sock -u root -p
   ```

   ```sql
   CREATE DATABASE orangehrm_qa CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
   CREATE USER 'orangehrm_qa'@'127.0.0.1' IDENTIFIED BY 'REPLACE_WITH_A_PRIVATE_PASSWORD';
   GRANT ALL PRIVILEGES ON `orangehrm\_qa`.* TO 'orangehrm_qa'@'127.0.0.1';
   ```

   The backslash limits the database grant to the literal underscore in `orangehrm_qa`. The account is for loopback TCP and has privileges only on this application database. [MariaDB GRANT documentation](https://mariadb.com/docs/server/reference/sql-statements/account-management-sql-statements/grant)

2. Visit [the local installer](http://localhost/orangehrm/installer/index.php). Select **Fresh Installation** and accept the license. At database configuration choose **Existing Empty Database**, enter host `127.0.0.1`, port `3306`, database `orangehrm_qa`, the dedicated account, and its password.
3. Review the System Check and address any failed prerequisites. Enter **OrangeHRM QA Testing** as the organization, choose the country, language and time zone for your tests, and create a private application administrator account. Use `http://localhost/orangehrm/` for the Application URL when prompted.
4. Finish installation. Open [the local login](http://localhost/orangehrm/web/index.php/auth/login), sign in, and check Dashboard, Recruitment, Candidates, and Vacancies. Log out, then open Candidates directly to confirm redirection. On the packaged release, the entry point redirects to `installer/index.php` until installed and then to `web/index.php/auth/login`. The local deployment adds the `/orangehrm` prefix compared with the public demo.

## Configure and verify Cypress

From the repository root, copy `cypress.env.example.json` to `cypress.env.json` if the file does not already exist, and set mode `600`. Set `BASE_URL` to `http://localhost/orangehrm`, `TARGET_ENV` to `local`, and enter the application credentials in `ADMIN_USERNAME` and `ADMIN_PASSWORD`. Use the app account from the wizard. The repository ignores `cypress.env.json`; each group member should create their own file.

Keep `ALLOW_RECORD_CHANGES` false for these checks. For a future authorized suite, the framework also requires `APPROVED_MUTATION_URL` to match the configured local or authorized remote base URL. Call `cy.requireRecordChanges()` in the suite's `beforeEach` before opening the app and `cy.requireRecordChanges({ checkPage: true })` before a record action. The known public demo host is blocked even when the flag is enabled.

```bash
npm ci
npm test -- --spec cypress/e2e/excel-reader.cy.js,cypress/e2e/smoke.cy.js,cypress/e2e/local-navigation.cy.js
```

The navigation spec runs only for `TARGET_ENV=local`. Browser state is isolated between tests. Mochawesome writes each run to a new `reports/runs/<run>/index.html`. The previous `reports/mochawesome` and `reports/evidence` directories can be retained as historical evidence.

## Service commands and troubleshooting

- Inspect services with `sudo /opt/lampp/lampp status` and use `/opt/lampp/bin/php -v`, `/opt/lampp/bin/php -m`, and `/opt/lampp/bin/mysql --version` for XAMPP's versions.
- If a service is stopped, start only what is needed with `sudo /opt/lampp/lampp startapache` or `sudo /opt/lampp/lampp startmysql`. The corresponding commands are `stopapache` and `stopmysql`. Both services also support TestLink, so coordinate before stopping either one.
- An HTTP 404 at the base URL means the app path is missing or Apache is serving a different document root. Check the package path and Apache error log at `/opt/lampp/logs/error_log`. An HTTP 403 from a non-loopback address is expected.
- If database setup fails, verify the new account connects to `orangehrm_qa` on `127.0.0.1:3306` and confirm the schema is empty. For a failed permission check, check ownership of the four directories from the deployment block, then review `src/log/installer.log`.
- Verify TestLink separately at [its login page](http://localhost/testlink/login.php) before and after setup.

## Verification on the inspected host

OrangeHRM Starter 5.9.1 was installed through the XAMPP wizard with a separate `orangehrm_qa` database, as reported by the installer operator. The installed application entry point redirected to `/orangehrm/web/index.php/auth/login` and returned HTTP 200. The existing TestLink login page also returned HTTP 200 after the installation.

An unauthenticated request to `/orangehrm/web/index.php/recruitment/viewCandidates` returned HTTP 302 to the local login page. Both routes preserved the `/orangehrm` prefix. Cypress rejected a public-demo configuration with record changes enabled during startup. Five additional offline assertions covered the demo host block, the default read-only local setting, and matching the current browser page to an explicitly approved target.

The local `cypress.env.json` is ignored by Git, has file mode `600`, and targets `http://localhost/orangehrm` with record changes disabled.

After the administrator credentials were configured, Cypress 16.5.0 in headless Chrome recorded **7 passed and 0 failed**. The three Excel integration tests and the local login smoke test passed. The local navigation spec verified administrator sign-in, dashboard access, Candidates and Vacancies navigation, logout, and an unauthenticated redirect from Candidates to login. TestLink's login page still returned HTTP 200 after the run.

The Mochawesome report is at `reports/runs/2026-12-08T10-45-05-079Z-b11663a9/index.html`. Failure screenshots were disabled for this credentialed run, and an audit of the report's execution data found neither configured credential value. The prior run with blank credentials remains at `reports/runs/2026-12-08T10-37-02-167Z-408424ec/index.html`.
