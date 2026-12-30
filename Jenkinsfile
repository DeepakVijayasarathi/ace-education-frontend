// ACE Education (I) frontend: test, build, put live, check, and go back to the previous version if the check fails.
// Runs on the ACE server's Jenkins (set up in ace-education-backend/deploy/server). Addresses and secrets
// are in /opt/ace/.env on the server, never here.
pipeline {
    agent any
    options { disableConcurrentBuilds(); timestamps(); timeout(time: 60, unit: 'MINUTES') }
    triggers { pollSCM('H/2 * * * *') }
    environment { COMPOSE = 'docker compose -f /opt/ace/docker-compose.yml --env-file /opt/ace/.env' }

    stages {
        // The code keeps placeholders; the real addresses come from the server, so a new domain needs only a new .env.
        stage('Addresses') {
            steps {
                sh '''
                    set -a; . /opt/ace/.env; set +a
                    sed -i "s/api\\.CHANGE-ME\\.invalid/$API_HOST/g; s/storage\\.CHANGE-ME\\.invalid/$API_HOST/g; s/jitsi\\.CHANGE-ME\\.invalid/$PORTAL_HOST/g" .env.production nginx.conf
                '''
            }
        }
        // A failing test stops here, before the running version is touched.
        stage('Test') {
            steps {
                sh '''
docker build -t ace-web:test -f - . <<'EOF'
FROM node:22-alpine
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npx vitest run --maxWorkers=2 --minWorkers=1 --testTimeout=30000
EOF
'''
            }
        }
        stage('Build') {
            steps {
                sh 'docker tag ace-web:latest ace-web:previous 2>/dev/null || true'
                sh 'docker build -t ace-web:latest -f Dockerfile .'
            }
        }
        stage('Deploy') {
            steps {
                script {
                    def live = { sh(returnStatus: true, script: '''
                        $COMPOSE up -d --force-recreate web
                        for i in $(seq 1 45); do
                            curl -fsS -m 5 http://web/ >/dev/null 2>&1 && exit 0
                            sleep 2
                        done
                        $COMPOSE logs --tail 60 web
                        exit 1''') == 0 }
                    if (!live()) {
                        if (sh(returnStatus: true, script: 'docker tag ace-web:previous ace-web:latest') == 0) { live() }
                        error('The new version did not answer. The previous one, if any, was put back; the reason is in the log above.')
                    }
                }
            }
        }
    }
    post { always { sh 'docker rmi ace-web:test >/dev/null 2>&1 || true; docker image prune -f >/dev/null'; cleanWs() } }
}
