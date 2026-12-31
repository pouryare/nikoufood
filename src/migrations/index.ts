import * as productRatings from './20261231_120000_product_ratings';
import * as indexNow from './20261230_120000_indexnow';
import * as seoWorkspace from './20261221_090000_seo_workspace';
import * as scheduledArticleJobs from './20261220_170000_scheduled_article_jobs';
import * as siteIntegrations from './20261220_000000_site_integrations';
import * as editorialCopyFields from './20261219_000000_editorial_copy_fields';
import * as migration_20261111_115438_initial from './20261111_115438_initial';
import * as migration_20261112_000501_wow_effects from './20261112_000501_wow_effects';
import * as migration_20261112_005019_sound_on_at_start from './20261112_005019_sound_on_at_start';
import * as migration_20261112_040113_section_refresh from './20261112_040113_section_refresh';
import * as migration_20261112_211904_round_four from './20261112_211904_round_four';
import * as migration_20261113_001128_round_five from './20261113_001128_round_five';
import * as migration_20261203_000000_alert_and_contact_tabs from './20261203_000000_alert_and_contact_tabs';
import * as migration_20261203_010000_users_api_key from './20261203_010000_users_api_key';
import * as migration_20261203_020000_fix_users_api_key_columns from './20261203_020000_fix_users_api_key_columns';
import * as migration_20261203_030000_home_partnership_section from './20261203_030000_home_partnership_section';
import * as migration_20261209_000000_about_board_members from './20261209_000000_about_board_members';
import * as migration_20261209_010000_hero_butter_variant from './20261209_010000_hero_butter_variant';
import * as migration_20261210_000000_butter_continuous_journey from './20261210_000000_butter_continuous_journey';
import * as migration_20261210_010000_hero_puddle_show from './20261210_010000_hero_puddle_show';

import * as migration_20261210_020000_home_film_versions from './20261210_020000_home_film_versions';
import * as migration_20261211_032500_film_caption_vignette from './20261211_032500_film_caption_vignette';

export const migrations = [
  {
    up: migration_20261111_115438_initial.up,
    down: migration_20261111_115438_initial.down,
    name: '20261111_115438_initial',
  },
  {
    up: migration_20261112_000501_wow_effects.up,
    down: migration_20261112_000501_wow_effects.down,
    name: '20261112_000501_wow_effects',
  },
  {
    up: migration_20261112_005019_sound_on_at_start.up,
    down: migration_20261112_005019_sound_on_at_start.down,
    name: '20261112_005019_sound_on_at_start',
  },
  {
    up: migration_20261112_040113_section_refresh.up,
    down: migration_20261112_040113_section_refresh.down,
    name: '20261112_040113_section_refresh',
  },
  {
    up: migration_20261112_211904_round_four.up,
    down: migration_20261112_211904_round_four.down,
    name: '20261112_211904_round_four',
  },
  {
    up: migration_20261113_001128_round_five.up,
    down: migration_20261113_001128_round_five.down,
    name: '20261113_001128_round_five',
  },
  {
    up: migration_20261203_000000_alert_and_contact_tabs.up,
    down: migration_20261203_000000_alert_and_contact_tabs.down,
    name: '20261203_000000_alert_and_contact_tabs',
  },
  {
    up: migration_20261203_010000_users_api_key.up,
    down: migration_20261203_010000_users_api_key.down,
    name: '20261203_010000_users_api_key',
  },
  {
    up: migration_20261203_020000_fix_users_api_key_columns.up,
    down: migration_20261203_020000_fix_users_api_key_columns.down,
    name: '20261203_020000_fix_users_api_key_columns',
  },
  {
    up: migration_20261203_030000_home_partnership_section.up,
    down: migration_20261203_030000_home_partnership_section.down,
    name: '20261203_030000_home_partnership_section',
  },
  {
    up: migration_20261209_000000_about_board_members.up,
    down: migration_20261209_000000_about_board_members.down,
    name: '20261209_000000_about_board_members',
  },
  {
    up: migration_20261209_010000_hero_butter_variant.up,
    down: migration_20261209_010000_hero_butter_variant.down,
    name: '20261209_010000_hero_butter_variant',
  },
  {
    name: '20261210_000000_butter_continuous_journey',
    up: migration_20261210_000000_butter_continuous_journey.up,
    down: migration_20261210_000000_butter_continuous_journey.down,
  },
  {
    name: '20261210_010000_hero_puddle_show',
    up: migration_20261210_010000_hero_puddle_show.up,
    down: migration_20261210_010000_hero_puddle_show.down,
  },
  {
    name: '20261210_020000_home_film_versions',
    up: migration_20261210_020000_home_film_versions.up,
    down: migration_20261210_020000_home_film_versions.down,
  },
  {
    name: '20261211_032500_film_caption_vignette',
    up: migration_20261211_032500_film_caption_vignette.up,
    down: migration_20261211_032500_film_caption_vignette.down,
  },
  { name: '20261219_000000_editorial_copy_fields', up: editorialCopyFields.up, down: editorialCopyFields.down },
  { name: '20261220_000000_site_integrations', up: siteIntegrations.up, down: siteIntegrations.down },
  { name: '20261220_170000_scheduled_article_jobs', up: scheduledArticleJobs.up, down: scheduledArticleJobs.down },
  { name: '20261221_090000_seo_workspace', up: seoWorkspace.up, down: seoWorkspace.down },
  { name: '20261230_120000_indexnow', up: indexNow.up, down: indexNow.down },
  { name: '20261231_120000_product_ratings', up: productRatings.up, down: productRatings.down },
];
