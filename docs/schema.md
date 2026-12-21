table users {
id bigint [primary key, increment]
email text [unique, check: `email = lower(email)`] // null = guest
last_seen_at timestamptz
created_at timestamptz [not null, default: `now()`]
}

table roasters {
id bigint [primary key, increment]
user_id bigint [not null]
name text [not null]
created_at timestamptz [not null, default: `now()`]

indexes {
(user_id, name) [unique]
}
}

table coffees {
id bigint [primary key, increment]
user_id bigint [not null]
name text [not null]
roaster_id bigint
roast_level roast_level [not null]
is_decaf boolean [not null, default: false]
archived_at timestamptz // null = active
created_at timestamptz [not null, default: `now()`]

indexes {
user_id
roaster_id
}
}

table coffee_bags {
id bigint [primary key, increment]
coffee_id bigint [not null]
roast_date date
weight_g smallint
price numeric(10,2)
opened_on date
finished_on date
created_at timestamptz [not null, default: `now()`]

indexes {
coffee_id
}
}

table coffee_origins {
id bigint [primary key, increment]
coffee_id bigint [not null]
process_id bigint
country text
region text
varietal text
altitude text
is_robusta boolean [not null, default: false]
blend_pct smallint [check: `blend_pct between 1 and 100`]

indexes {
coffee_id
process_id
}
}

table coffee_flavours {
id bigint [primary key, increment]
user_id bigint [not null]
name text [not null]
created_at timestamptz [not null, default: `now()`]

indexes {
(user_id, name) [unique]
}
}

table coffee_flavour_profiles {
coffee_id bigint [not null]
flavour_id bigint [not null]

indexes {
(coffee_id, flavour_id) [pk]
flavour_id
}
}

table processing_methods {
id bigint [primary key, increment]
user_id bigint [not null]
name text [not null]
created_at timestamptz [not null, default: `now()`]

indexes {
(user_id, name) [unique]
}
}

table brewing_methods {
id bigint [primary key, increment]
name text [not null, unique]
caffeine_yield numeric(4,1) [not null, check: `caffeine_yield > 0`] // mg per g of coffee
}

table method_techniques {
id bigint [primary key, increment]
user_id bigint [not null]
method_id bigint [not null]
name text [not null]
description text
source_url text
ratio numeric(4,1) // 15 is 1:15
grind_hint text
target_time_s integer
archived_at timestamptz // null = active
created_at timestamptz [not null, default: `now()`]

indexes {
(user_id, method_id)
}
}

table technique_steps {
id bigint [primary key, increment]
technique_id bigint [not null]
position smallint [not null]
start_time_s integer
water_pct smallint [check: `water_pct between 0 and 100`]
instruction text

indexes {
(technique_id, position) [unique]
}
}

table grinders {
id bigint [primary key, increment]
user_id bigint [not null]
name text [not null]
is_manual boolean [not null, default: false]
setting_low numeric(4,1) // minimum tick or allowed grind size
setting_high numeric(4,1) // maximum tick or allowed grind size
details text
archived_at timestamptz // null = active
created_at timestamptz [not null, default: `now()`]

indexes {
user_id
}

checks {
`setting_low < setting_high` [name: 'grinders_setting_range']
}
}

table filters {
id bigint [primary key, increment]
user_id bigint [not null]
name text [not null]
material filter_material [not null]
shape filter_shape [not null]
details text
archived_at timestamptz // null = active
created_at timestamptz [not null, default: `now()`]

indexes {
user_id
}
}

table espresso_machines {
id bigint [primary key, increment]
user_id bigint [not null]
name text [not null]
details text
archived_at timestamptz // null = active
created_at timestamptz [not null, default: `now()`]

indexes {
user_id
}
}

table brews {
id bigint [primary key, increment]
user_id bigint [not null]
coffee_id bigint [not null]
bag_id bigint
method_id bigint [not null]
technique_id bigint
grinder_id bigint
grind_setting numeric(4,1) // within grinders setting_low and high
grind_note text // for grinders without numeric range
filter_id bigint
espresso_machine_id bigint
dose_g numeric(4,1) [not null, check: `dose_g > 0`]
water_g numeric(5,1)
water_temp_c numeric(4,1)
ext_time_s integer
brew_weight_g numeric(5,1)
rating smallint [check: `rating between 1 and 10`]
aroma smallint [check: `aroma between 1 and 5`]
sweetness smallint [check: `sweetness between 1 and 5`]
body smallint [check: `body between 1 and 5`]
acidity smallint [check: `acidity between 1 and 5`]
bitterness smallint [check: `bitterness between 1 and 5`]
notes text
brewed_at timestamptz [not null]
created_at timestamptz [not null, default: `now()`]

indexes {
(user_id, brewed_at)
coffee_id
bag_id
}
}

table drinks {
id bigint [primary key, increment]
user_id bigint
name text [not null]
serving_ml numeric(5,1) [check: `serving_ml > 0`]
caffeine_mg numeric(5,1) [not null] // per serving
caffeine_low_mg numeric(5,1) [not null]
caffeine_high_mg numeric(5,1) [not null]
archived_at timestamptz
created_at timestamptz [not null, default: `now()`]

indexes {
user_id
}

checks {
`0 <= caffeine_low_mg and caffeine_low_mg <= caffeine_mg and caffeine_mg <= caffeine_high_mg` [name: 'drinks_caffeine_range']
}
}

table caffeine_intakes {
id bigint [primary key, increment]
user_id bigint [not null]
brew_id bigint
drink_id bigint
name text // copy of the drink's name, null for brews
brew_fraction numeric(4,3) [check: `brew_fraction > 0 and brew_fraction <= 1`]
servings numeric(6,3) [check: `servings > 0`]
caffeine_mg numeric(6,1) [not null]
caffeine_low_mg numeric(6,1) [not null]
caffeine_high_mg numeric(6,1) [not null]
started_at timestamptz [not null]
duration_min smallint [not null, default: 5, check: `duration_min between 0 and 480`]
created_at timestamptz [not null, default: `now()`]

indexes {
(user_id, started_at)
brew_id
drink_id
}

checks {
`(brew_id is not null and brew_fraction is not null and drink_id is null and name is null and servings is null) or (brew_id is null and brew_fraction is null and name is not null and servings is not null)` [name: 'caffeine_intakes_source']
`0 <= caffeine_low_mg and caffeine_low_mg <= caffeine_mg and caffeine_mg <= caffeine_high_mg` [name: 'caffeine_intakes_caffeine_range']
}
}

table caffeine_resets {
id bigint [primary key, increment]
user_id bigint [not null]
reset_at timestamptz [not null]

    indexes {
        (user_id, reset_at)
    }

}

table user_settings {
user_id bigint [primary key]
half_life_h numeric(3,1) [not null, default: 5, check: `half_life_h between 1.5 and 9.5`]
daily_limit_mg smallint [not null, default: 400, check: `daily_limit_mg between 50 and 600`]
sleep_threshold_mg smallint [not null, default: 60, check: `sleep_threshold_mg between 5 and 200`]
bedtime_start_min smallint [not null, default: 1380, check: `bedtime_start_min between 0 and 1439`] // minutes after midnight, 1380 = 23:00
bedtime_end_min smallint [not null, default: 0, check: `bedtime_end_min between 0 and 1439`] // 0 = 00:00

checks {
`(bedtime_end_min - bedtime_start_min + 1440) % 1440 between 15 and 240` [name: 'user_settings_bedtime_length']
}
}

enum roast_level {
light
medium_light
medium
medium_dark
dark
}

enum filter_material {
paper
cloth
plastic
metal
other
}

enum filter_shape {
cone
flat_cone
disk
basket
wavy_basket
sack
other
}

// ownership: deleting a user removes their data
Ref: "users"."id" <? "roasters"."user_id" [delete: cascade]
Ref: "users"."id" <? "coffees"."user_id" [delete: cascade]
Ref: "users"."id" <? "coffee_flavours"."user_id" [delete: cascade]
Ref: "users"."id" <? "processing_methods"."user_id" [delete: cascade]
Ref: "users"."id" <? "method_techniques"."user_id" [delete: cascade]
Ref: "users"."id" <? "grinders"."user_id" [delete: cascade]
Ref: "users"."id" <? "filters"."user_id" [delete: cascade]
Ref: "users"."id" <? "espresso_machines"."user_id" [delete: cascade]
Ref: "users"."id" <? "brews"."user_id" [delete: cascade]
Ref: "users"."id" ?<? "drinks"."user_id" [delete: cascade]
Ref: "users"."id" <? "caffeine_intakes"."user_id" [delete: cascade]
Ref: "users"."id" <? "caffeine_resets"."user_id" [delete: cascade]
Ref: "users"."id" - "user_settings"."user_id" [delete: cascade]
// coffees
Ref: "roasters"."id" ?<? "coffees"."roaster_id" [delete: set null]
Ref: "coffees"."id" <? "coffee_origins"."coffee_id" [delete: cascade]
Ref: "processing_methods"."id" ?<? "coffee_origins"."process_id" [delete: set null]
Ref: "coffees"."id" <? "coffee_flavour_profiles"."coffee_id" [delete: cascade]
Ref: "coffee_flavours"."id" <? "coffee_flavour_profiles"."flavour_id" [delete: cascade]
Ref: "coffees"."id" <? "coffee_bags"."coffee_id" [delete: cascade]
// techniques
Ref: "brewing_methods"."id" <? "method_techniques"."method_id"
Ref: "method_techniques"."id" <? "technique_steps"."technique_id" [delete: cascade]
// brews
Ref: "coffees"."id" <? "brews"."coffee_id"
Ref: "coffee_bags"."id" ?<? "brews"."bag_id" [delete: set null]
Ref: "brewing_methods"."id" <? "brews"."method_id"
Ref: "method_techniques"."id" ?<? "brews"."technique_id"
Ref: "grinders"."id" ?<? "brews"."grinder_id"
Ref: "filters"."id" ?<? "brews"."filter_id"
Ref: "espresso_machines"."id" ?<? "brews"."espresso_machine_id"
// caffeine
Ref: "brews"."id" ?<? "caffeine_intakes"."brew_id" [delete: cascade]
Ref: "drinks"."id" ?<? "caffeine_intakes"."drink_id" [delete: set null]
