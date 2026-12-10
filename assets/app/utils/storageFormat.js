// Keep this file dependency-free so it can be unit tested without WordPress externals.
export const ARRAY_FIELD_TYPES = [ 'checkbox_list', 'checkbox_tree', 'select_tree' ];

/**
 * Storage format of types that always store the same shape.
 * none: no meta value (taxonomy only sets post terms).
 */
const TYPE_FORMATS = {
	...Object.fromEntries( [ 'button', 'custom_html', 'divider', 'heading', 'tab', 'taxonomy' ].map( t => [ t, 'none' ] ) ),
	...Object.fromEntries( [ 'checkbox', 'switch' ].map( t => [ t, 'boolean' ] ) ),
	// Each composite type has its own structure, so each is its own format.
	...Object.fromEntries( [ 'group', 'key_value', 'fieldset_text', 'background', 'link' ].map( t => [ t, `nested:${ t }` ] ) ),
	// Always an array (even without multiple). Align with Meta Box save behavior.
	...Object.fromEntries( [
		'autocomplete', 'checkbox_list', 'file', 'file_advanced', 'file_upload',
		'image', 'image_advanced', 'image_upload', 'text_list', 'video',
		...ARRAY_FIELD_TYPES,
	].map( t => [ t, 'array' ] ) ),
};

/** Types with `multiple` that store an array. taxonomy_advanced is excluded: it stores a comma-separated string. */
const MULTIPLE_TYPES = [ 'button_group', 'image_select', 'model', 'post', 'select', 'select_advanced', 'user' ];

/** Types with the `field_type` setting. */
const FIELD_TYPE_TYPES = [ 'model', 'post', 'sidebar', 'taxonomy_advanced', 'user' ];

export const getStorageFormat = ( field = {} ) => {
	const type = field.type || '';

	if ( TYPE_FORMATS[ type ] ) {
		return TYPE_FORMATS[ type ];
	}
	if ( FIELD_TYPE_TYPES.includes( type ) && ARRAY_FIELD_TYPES.includes( field.field_type ) ) {
		return 'array';
	}
	if ( MULTIPLE_TYPES.includes( type ) && field.multiple ) {
		return 'array';
	}

	return 'scalar';
};

/** Field has no saved meta value. */
const hasNoSavedValue = field => (
	( ( field._new || field._no_data ) && ! field._id_changed )
	|| field.save_field === false
	|| ( field.type === 'post' && field.parent )
);

export const isStorageFormatDifferent = ( fromField, toType ) => {
	if ( ! fromField?.type || ! toType || fromField.type === toType ) {
		return false;
	}
	if ( hasNoSavedValue( fromField ) ) {
		return false;
	}

	const fromFormat = getStorageFormat( fromField );
	const toFormat   = getStorageFormat( { ...fromField, type: toType } );

	// Neither side reads/writes meta: existing data stays in the DB untouched.
	if ( fromFormat === 'none' || toFormat === 'none' ) {
		return false;
	}

	// A stored 1/0 is still readable by a single-value field; the reverse loses values (radio → switch).
	if ( fromFormat === 'boolean' && toFormat === 'scalar' ) {
		return false;
	}

	return fromFormat !== toFormat;
};
