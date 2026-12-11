// Keep this file dependency-free so it can be unit tested without WordPress externals.

/** Object-choice field_type values that always store a serialized array. */
export const ARRAY_FIELD_TYPES = [ 'checkbox_list', 'checkbox_tree', 'select_tree' ];

// These types save no meta value. The taxonomy field only sets post terms.
const NO_META_TYPES = [ 'button', 'custom_html', 'divider', 'heading', 'tab', 'taxonomy' ];

const BOOLEAN_TYPES = [ 'checkbox', 'switch' ];

// Each of these types has its own data structure.
const NESTED_TYPES = [ 'group', 'key_value', 'fieldset_text', 'background', 'link' ];

// These types always save an array, also without `multiple`.
const ARRAY_TYPES = [
	'autocomplete', 'file', 'file_advanced', 'file_upload',
	'image', 'image_advanced', 'image_upload', 'text_list', 'video',
	...ARRAY_FIELD_TYPES,
];

// These types save an array when `multiple` is on. taxonomy_advanced is not here: it saves a comma-separated string.
const MULTIPLE_TYPES = [ 'button_group', 'image_select', 'model', 'post', 'select', 'select_advanced', 'sidebar', 'user' ];

// These types have the `field_type` setting.
const FIELD_TYPE_TYPES = [ 'model', 'post', 'sidebar', 'user' ];

export const getStorageFormat = ( { type, multiple, field_type } ) => {
	if ( NO_META_TYPES.includes( type ) ) {
		return 'none';
	}
	if ( BOOLEAN_TYPES.includes( type ) ) {
		return 'boolean';
	}
	if ( NESTED_TYPES.includes( type ) ) {
		return type;
	}
	if (
		ARRAY_TYPES.includes( type )
		|| ( MULTIPLE_TYPES.includes( type ) && multiple )
		|| ( FIELD_TYPE_TYPES.includes( type ) && ARRAY_FIELD_TYPES.includes( field_type ) )
	) {
		return 'array';
	}

	return 'scalar';
};

export const isStorageFormatDifferent = ( fromField, toType ) => {
	// A field that is added in this session has no saved value.
	if ( ! toType || fromField.type === toType || fromField._new ) {
		return false;
	}

	const fromFormat = getStorageFormat( fromField );
	const toFormat = getStorageFormat( { ...fromField, type: toType } );

	// If one type saves no meta, the data in the database does not change.
	if ( fromFormat === 'none' || toFormat === 'none' ) {
		return false;
	}

	// A single-value field can read a saved 1/0. The reverse loses values (radio → switch).
	return fromFormat !== toFormat && ! ( fromFormat === 'boolean' && toFormat === 'scalar' );
};
