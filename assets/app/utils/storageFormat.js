/** Object-choice field_type values that always store a serialized array. */
const ARRAY_FIELD_TYPES = [ 'checkbox_list', 'checkbox_tree', 'select_tree' ];

/** No meta value stored. */
const NONE_TYPES = [ 'button', 'custom_html', 'divider', 'heading', 'tab' ];

/** Always boolean 0/1. */
const BOOLEAN_TYPES = [ 'checkbox', 'switch' ];

/** Always nested structure. */
const NESTED_TYPES = [ 'group', 'key_value', 'fieldset_text', 'background', 'link' ];

/**
 * Always store an array of values/IDs (even without multiple).
 * Align with Meta Box save behavior, not SQL column suggestions.
 */
const ALWAYS_ARRAY_TYPES = [
	'checkbox_list',
	'file',
	'file_advanced',
	'file_upload',
	'image',
	'image_advanced',
	'image_upload',
	'text_list',
	'video',
];

/**
 * Resolve how a field stores values in the DB.
 * Uses type + multiple + field_type (same signals as columnTypes / Generator).
 *
 * @param {Object} field Field settings (or partial { type, multiple, field_type }).
 * @return {'none'|'boolean'|'scalar'|'array'|'nested'}
 */
export const getStorageFormat = ( field = {} ) => {
	const type = field.type || '';

	if ( NONE_TYPES.includes( type ) ) {
		return 'none';
	}
	if ( BOOLEAN_TYPES.includes( type ) ) {
		return 'boolean';
	}
	if ( NESTED_TYPES.includes( type ) ) {
		return 'nested';
	}
	if ( ALWAYS_ARRAY_TYPES.includes( type ) ) {
		return 'array';
	}
	// Object-choice field_type forces array (post/taxonomy displayed as checkbox_list, etc.)
	if ( ARRAY_FIELD_TYPES.includes( field.field_type ) || ARRAY_FIELD_TYPES.includes( type ) ) {
		return 'array';
	}
	if ( field.multiple ) {
		return 'array';
	}

	// single_image, file_input, post, user, taxonomy, taxonomy_advanced, model,
	// select, radio, text, … → one value unless multiple / field_type above.
	return 'scalar';
};

/**
 * @param {Object} fromField Current field settings.
 * @param {string} toType    New field type slug.
 * @return {boolean}
 */
export const isStorageFormatDifferent = ( fromField, toType ) => {
	if ( ! fromField?.type || ! toType || fromField.type === toType ) {
		return false;
	}
	// New field has no saved data yet.
	if ( fromField._new ) {
		return false;
	}

	const fromFormat = getStorageFormat( fromField );
	// Target: same multiple/field_type until user changes them after switch.
	const toFormat = getStorageFormat( {
		type: toType,
		multiple: fromField.multiple,
		field_type: fromField.field_type,
	} );

	return fromFormat !== toFormat;
};