/**
 * Storage format groups for Meta Box field types.
 * Used to warn when changing type may make existing values unreadable.
 */
const STORAGE_FORMATS = {
	// No value stored
	button: 'none',
	custom_html: 'none',
	divider: 'none',
	heading: 'none',
	tab: 'none',

	// Scalar string / number
	text: 'scalar',
	textarea: 'scalar',
	email: 'scalar',
	url: 'scalar',
	password: 'scalar',
	number: 'scalar',
	range: 'scalar',
	slider: 'scalar',
	color: 'scalar',
	date: 'scalar',
	datetime: 'scalar',
	time: 'scalar',
	oembed: 'scalar',
	wysiwyg: 'scalar',
	block_editor: 'scalar',
	map: 'scalar',
	osm: 'scalar',
	icon: 'scalar',
	hidden: 'scalar',
	radio: 'scalar',
	button_group: 'scalar',
	image_select: 'scalar',
	select: 'scalar',
	select_advanced: 'scalar',
	autocomplete: 'scalar',
	sidebar: 'scalar',

	// Boolean / 0-1
	checkbox: 'boolean',
	switch: 'boolean',

	// Array of values / IDs
	checkbox_list: 'array',
	checkbox_tree: 'array',
	select_tree: 'array',
	text_list: 'array',
	file: 'array',
	file_advanced: 'array',
	file_input: 'array',
	file_upload: 'array',
	image: 'array',
	image_advanced: 'array',
	image_upload: 'array',
	single_image: 'array',
	video: 'array',
	post: 'array',
	taxonomy: 'array',
	taxonomy_advanced: 'array',
	user: 'array',
	model: 'array',

	// Nested structures
	group: 'nested',
	key_value: 'nested',
	fieldset_text: 'nested',
	background: 'nested',
	link: 'nested',
};

export const getStorageFormat = type => STORAGE_FORMATS[ type ] || 'scalar';

export const isStorageFormatDifferent = ( fromType, toType ) => {
	if ( !fromType || !toType || fromType === toType ) {
		return false;
	}
	return getStorageFormat( fromType ) !== getStorageFormat( toType );
};
