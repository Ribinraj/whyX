#!/usr/bin/env bash
set -euo pipefail

workspace_dir=$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)
secrets_file="$workspace_dir/.secrets/gcp-maps.env"

if [[ ! -f "$secrets_file" ]]; then
  echo "Missing .secrets/gcp-maps.env. Provision or restore the restricted local development keys first." >&2
  exit 1
fi

set -a
# shellcheck disable=SC1090
source "$secrets_file"
set +a
umask 077

customer_web_env="$workspace_dir/apps/customer-web/.env.local"
{
  echo "NEXT_PUBLIC_API_URL=http://localhost:4000/api/v1"
  echo "NEXT_PUBLIC_SITE_URL=http://localhost:3000"
  echo "NEXT_PUBLIC_APP_ENV=development"
  echo "NEXT_PUBLIC_SHOW_DEV_OTP=true"
} > "$customer_web_env"

write_mobile_secrets() {
  local app_dir=$1
  local android_key=$2
  local ios_key=$3

  if [[ -d "$app_dir/android" ]]; then
    printf 'MAPS_API_KEY=%s\n' "$android_key" > "$app_dir/android/maps.properties"
  fi
  if [[ -d "$app_dir/ios/Flutter" ]]; then
    printf 'GOOGLE_MAPS_API_KEY=%s\n' "$ios_key" > "$app_dir/ios/Flutter/MapsSecrets.xcconfig"
  fi
}

write_mobile_secrets "$workspace_dir/apps/customer-mobile" \
  "$WHYX_CUSTOMER_ANDROID_MAPS_KEY" "$WHYX_CUSTOMER_IOS_MAPS_KEY"
write_mobile_secrets "$workspace_dir/apps/employee-mobile" \
  "$WHYX_EMPLOYEE_ANDROID_MAPS_KEY" "$WHYX_EMPLOYEE_IOS_MAPS_KEY"

echo "Configured ignored local Maps files for the available applications. No key values were printed."
