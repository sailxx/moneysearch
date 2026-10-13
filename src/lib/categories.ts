/** Готовые ниши для поиска. `osm` — фильтры тегов OpenStreetMap для Overpass. */
export interface Category {
	id: string;
	label: string;
	osm: string[];
}

export const CATEGORIES: Category[] = [
	{ id: 'dentist', label: 'Стоматологии', osm: ['"amenity"="dentist"', '"healthcare"="dentist"'] },
	{ id: 'clinic', label: 'Клиники и медцентры', osm: ['"amenity"="clinic"', '"amenity"="doctors"'] },
	{ id: 'veterinary', label: 'Ветклиники', osm: ['"amenity"="veterinary"'] },
	{ id: 'beauty', label: 'Салоны красоты', osm: ['"shop"="beauty"'] },
	{ id: 'hairdresser', label: 'Парикмахерские и барбершопы', osm: ['"shop"="hairdresser"'] },
	{ id: 'massage', label: 'Массаж и SPA', osm: ['"shop"="massage"', '"leisure"="sauna"', '"amenity"="public_bath"'] },
	{ id: 'tattoo', label: 'Тату-салоны', osm: ['"shop"="tattoo"'] },
	{ id: 'fitness', label: 'Фитнес и спорт', osm: ['"leisure"="fitness_centre"', '"leisure"="sports_centre"'] },
	{ id: 'car_repair', label: 'Автосервисы', osm: ['"shop"="car_repair"'] },
	{ id: 'tyres', label: 'Шиномонтаж', osm: ['"shop"="tyres"'] },
	{ id: 'car_wash', label: 'Автомойки', osm: ['"amenity"="car_wash"'] },
	{ id: 'car', label: 'Автосалоны', osm: ['"shop"="car"'] },
	{ id: 'driving_school', label: 'Автошколы', osm: ['"amenity"="driving_school"'] },
	{ id: 'cafe', label: 'Кафе', osm: ['"amenity"="cafe"'] },
	{ id: 'restaurant', label: 'Рестораны', osm: ['"amenity"="restaurant"'] },
	{ id: 'bakery', label: 'Пекарни и кондитерские', osm: ['"shop"="bakery"', '"shop"="confectionery"', '"shop"="pastry"'] },
	{ id: 'hotel', label: 'Гостиницы и хостелы', osm: ['"tourism"="hotel"', '"tourism"="guest_house"', '"tourism"="hostel"'] },
	{ id: 'travel', label: 'Турагентства', osm: ['"shop"="travel_agency"', '"office"="travel_agent"'] },
	{ id: 'lawyer', label: 'Юристы', osm: ['"office"="lawyer"'] },
	{ id: 'notary', label: 'Нотариусы', osm: ['"office"="notary"'] },
	{ id: 'accountant', label: 'Бухгалтерия', osm: ['"office"="accountant"', '"office"="tax_advisor"'] },
	{ id: 'estate', label: 'Агентства недвижимости', osm: ['"office"="estate_agent"'] },
	{ id: 'language', label: 'Учебные центры и курсы', osm: ['"amenity"="language_school"', '"amenity"="training"', '"amenity"="music_school"'] },
	{ id: 'florist', label: 'Цветочные магазины', osm: ['"shop"="florist"'] },
	{ id: 'furniture', label: 'Мебель', osm: ['"shop"="furniture"', '"shop"="kitchen"', '"craft"="carpenter"'] },
	{ id: 'building', label: 'Стройматериалы', osm: ['"shop"="doityourself"', '"shop"="hardware"', '"shop"="trade"'] },
	{ id: 'optician', label: 'Оптики', osm: ['"shop"="optician"'] },
	{ id: 'dry_cleaning', label: 'Химчистки и прачечные', osm: ['"shop"="dry_cleaning"', '"shop"="laundry"'] },
	{ id: 'repair', label: 'Ремонт техники', osm: ['"craft"="electronics_repair"', '"shop"="mobile_phone"', '"shop"="computer"'] },
	{ id: 'print', label: 'Типографии', osm: ['"shop"="copyshop"', '"craft"="printer"'] },
	{ id: 'funeral', label: 'Ритуальные услуги', osm: ['"shop"="funeral_directors"'] },
	{ id: 'pet', label: 'Зоомагазины и груминг', osm: ['"shop"="pet"', '"shop"="pet_grooming"'] }
];

export const categoryById = (id: string) => CATEGORIES.find((c) => c.id === id);
