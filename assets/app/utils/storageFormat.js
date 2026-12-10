export const ARRAY_FIELD_TYPES = [ 'checkbox_list', 'checkbox_tree', 'select_tree' ];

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

/** Types that expose the `multiple` setting (RestApi/Fields.php, ModelField.php). */
const MULTIPLE_TYPES = [
	'button_group', 'image_select', 'model', 'post', 'select',
	'select_advanced', 'taxonomy', 'taxonomy_advanced', 'user',
];

/** Types that expose the `field_type` setting. */
const FIELD_TYPE_TYPES = [ 'post', 'taxonomy', 'taxonomy_advanced', 'user' ];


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
	if ( ALWAYS_ARRAY_TYPES.includes( type ) || ARRAY_FIELD_TYPES.includes( type ) ) {
		return 'array';
	}
	// Read the flags only when the type supports them; stale values are ignored.
	if ( FIELD_TYPE_TYPES.includes( type ) && ARRAY_FIELD_TYPES.includes( field.field_type ) ) {
		return 'array';
	}
	if ( MULTIPLE_TYPES.includes( type ) && field.multiple ) {
		return 'array';
	}

	return 'scalar';
};

export const isStorageFormatDifferent = ( fromField, toType ) => {
	if ( ! fromField?.type || ! toType || fromField.type === toType ) {
		return false;
	}
	// New, duplicated or pasted field: no saved data yet.
	if ( fromField._new || fromField._no_data ) {
		return false;
	}

	const fromFormat = getStorageFormat( fromField );
	// Field type that stores no meta (heading, divider...).
	if ( fromFormat === 'none' ) {
		return false;
	}

	return fromFormat !== getStorageFormat( { ...fromField, type: toType } );
};
