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
country text [not null]
region text
varietal text
altitude text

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
icon_url text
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
target_time_s smallint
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
start_time_s smallint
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
dose_g numeric(4,1)
water_g numeric(5,1)
water_temp_c numeric(4,1)
ext_time_s smallint
brew_weight_g numeric(5,1)
rating smallint [check: `rating between 1 and 10`]
aroma smallint [check: `aroma between 1 and 5`]
sweetness smallint [check: `sweetness between 1 and 5`]
body smallint [check: `body between 1 and 5`]
acidity smallint [check: `acidity between 1 and 5`]
bitterness smallint [check: `bitterness between 1 and 5`]
notes text
brewed_at timestamptz [not null] // date and time
created_at timestamptz [not null, default: `now()`]

indexes {
(user_id, brewed_at)
coffee_id
bag_id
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
}

enum filter_shape {
cone
flat_cone
disk
basket
wavy_basket
sack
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
