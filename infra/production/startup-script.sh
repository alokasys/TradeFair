#!/bin/bash
# Copy of the mindmesh-backend VM's `startup-script` metadata, which was
# removed on 2026-10-28. It's the original provisioning script, but as
# metadata it ran on every boot, upgrading Docker and so restarting every
# database whenever a new release was out. See CLAUDE.md, "Production
# access". Use this copy to provision a new VM, then remove the key again:
#   gcloud compute instances add-metadata <vm> --zone us-central1-a \
#     --project mindmesh-edu --metadata-from-file startup-script=infra/production/startup-script.sh
set -e
apt-get update
apt-get install -y ca-certificates curl gnupg
install -m 0755 -d /etc/apt/keyrings
curl -fsSL https://download.docker.com/linux/debian/gpg -o /etc/apt/keyrings/docker.asc
chmod a+r /etc/apt/keyrings/docker.asc
echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/debian $(. /etc/os-release && echo "$VERSION_CODENAME") stable" | tee /etc/apt/sources.list.d/docker.list > /dev/null
apt-get update
apt-get install -y docker-ce docker-ce-cli containerd.io docker-compose-plugin
systemctl enable docker
systemctl start docker
mkdir -p /opt/mindmesh
