import { getStorageFormat, isStorageFormatDifferent } from './storageFormat';

describe( 'getStorageFormat', () => {
	it( 'treats single_image / post / user as scalar by default', () => {
		expect( getStorageFormat( { type: 'single_image' } ) ).toBe( 'scalar' );
		expect( getStorageFormat( { type: 'post' } ) ).toBe( 'scalar' );
		expect( getStorageFormat( { type: 'user' } ) ).toBe( 'scalar' );
		expect( getStorageFormat( { type: 'file_input' } ) ).toBe( 'scalar' );
	} );

	it( 'treats post/user as array when multiple', () => {
		expect( getStorageFormat( { type: 'post', multiple: true } ) ).toBe( 'array' );
		expect( getStorageFormat( { type: 'user', multiple: true } ) ).toBe( 'array' );
	} );

	it( 'treats field_type checkbox_list as array', () => {
		expect( getStorageFormat( { type: 'post', field_type: 'checkbox_list' } ) ).toBe( 'array' );
		expect( getStorageFormat( { type: 'post', field_type: 'select_tree' } ) ).toBe( 'array' );
	} );

	it( 'treats select multiple as array', () => {
		expect( getStorageFormat( { type: 'select', multiple: true } ) ).toBe( 'array' );
		expect( getStorageFormat( { type: 'select' } ) ).toBe( 'scalar' );
	} );

	it( 'treats switch/checkbox as boolean', () => {
		expect( getStorageFormat( { type: 'switch' } ) ).toBe( 'boolean' );
		expect( getStorageFormat( { type: 'checkbox' } ) ).toBe( 'boolean' );
	} );
} );

describe( 'isStorageFormatDifferent', () => {
	it( 'warns select(multiple) → text', () => {
		expect( isStorageFormatDifferent( { type: 'select', multiple: true }, 'text' ) ).toBe( true );
	} );

	it( 'does not warn single_image → text', () => {
		expect( isStorageFormatDifferent( { type: 'single_image' }, 'text' ) ).toBe( false );
	} );

	it( 'warns text → image', () => {
		expect( isStorageFormatDifferent( { type: 'text' }, 'image' ) ).toBe( true );
	} );

	it( 'warns radio → switch', () => {
		expect( isStorageFormatDifferent( { type: 'radio' }, 'switch' ) ).toBe( true );
	} );

	it( 'skips new fields', () => {
		expect( isStorageFormatDifferent( { type: 'text', _new: true }, 'image' ) ).toBe( false );
	} );

	it( 'does not warn same format', () => {
		expect( isStorageFormatDifferent( { type: 'radio' }, 'select' ) ).toBe( false );
		expect( isStorageFormatDifferent( { type: 'text' }, 'textarea' ) ).toBe( false );
	} );

	it( 'warns post(checkbox_list) → text', () => {
		expect( isStorageFormatDifferent( { type: 'post', field_type: 'checkbox_list' }, 'text' ) ).toBe( true );
	} );

	it( 'does not warn when multiple carries to a type that supports it', () => {
		expect( isStorageFormatDifferent( { type: 'select', multiple: true }, 'select_advanced' ) ).toBe( false );
		expect( isStorageFormatDifferent( { type: 'select', multiple: true }, 'radio' ) ).toBe( true );
	} );

	it( 'ignores stale multiple/field_type on unsupported types', () => {
		expect( isStorageFormatDifferent( { type: 'text', multiple: true }, 'textarea' ) ).toBe( false );
		expect( isStorageFormatDifferent( { type: 'text', field_type: 'checkbox_list' }, 'image' ) ).toBe( true );
	} );

	it( 'does not warn for fields that store nothing', () => {
		expect( isStorageFormatDifferent( { type: 'heading' }, 'text' ) ).toBe( false );
	} );

	it( 'skips duplicated/pasted fields', () => {
		expect( isStorageFormatDifferent( { type: 'image', _no_data: true }, 'text' ) ).toBe( false );
	} );

	it( 'treats autocomplete as array', () => {
		expect( isStorageFormatDifferent( { type: 'autocomplete' }, 'text' ) ).toBe( true );
	} );

	it( 'reads array field_type on sidebar and model', () => {
		expect( isStorageFormatDifferent( { type: 'sidebar', field_type: 'checkbox_list' }, 'text' ) ).toBe( true );
		expect( isStorageFormatDifferent( { type: 'model', field_type: 'checkbox_list' }, 'text' ) ).toBe( true );
		expect( isStorageFormatDifferent( { type: 'model', multiple: true }, 'text' ) ).toBe( true );
	} );

	it( 'does not warn for fields that save no value', () => {
		expect( isStorageFormatDifferent( { type: 'taxonomy', multiple: true }, 'text' ) ).toBe( false );
		expect( isStorageFormatDifferent( { type: 'post', multiple: true, parent: true }, 'text' ) ).toBe( false );
		expect( isStorageFormatDifferent( { type: 'select', multiple: true, save_field: false }, 'text' ) ).toBe( false );
	} );

	it( 'warns between different composite types', () => {
		expect( isStorageFormatDifferent( { type: 'link' }, 'background' ) ).toBe( true );
		expect( isStorageFormatDifferent( { type: 'key_value' }, 'group' ) ).toBe( true );
	} );

	it( 'boolean → scalar is safe, scalar → boolean is not', () => {
		expect( isStorageFormatDifferent( { type: 'checkbox' }, 'text' ) ).toBe( false );
		expect( isStorageFormatDifferent( { type: 'checkbox' }, 'switch' ) ).toBe( false );
		expect( isStorageFormatDifferent( { type: 'text' }, 'checkbox' ) ).toBe( true );
		expect( isStorageFormatDifferent( { type: 'checkbox' }, 'image' ) ).toBe( true );
	} );

	it( 'does not warn when the target type stores no meta', () => {
		expect( isStorageFormatDifferent( { type: 'text' }, 'heading' ) ).toBe( false );
		expect( isStorageFormatDifferent( { type: 'text' }, 'divider' ) ).toBe( false );
		expect( isStorageFormatDifferent( { type: 'image' }, 'taxonomy' ) ).toBe( false );
	} );

	it( 'does not trust _new/_no_data after the id was edited', () => {
		expect( isStorageFormatDifferent( { type: 'image', _no_data: true, _id_edited: true }, 'text' ) ).toBe( true );
		expect( isStorageFormatDifferent( { type: 'image', _new: true, _id_edited: true }, 'text' ) ).toBe( true );
		expect( isStorageFormatDifferent( { type: 'image', _no_data: true }, 'text' ) ).toBe( false );
		// _id_changed only stops auto-generating the id (set on name blur), so it must not matter.
		expect( isStorageFormatDifferent( { type: 'image', _no_data: true, _id_changed: true }, 'text' ) ).toBe( false );
	} );

	it( 'taxonomy_advanced is always a comma-separated string', () => {
		expect( isStorageFormatDifferent( { type: 'taxonomy_advanced', multiple: true }, 'text' ) ).toBe( false );
		expect( isStorageFormatDifferent( { type: 'taxonomy_advanced', field_type: 'checkbox_list' }, 'text' ) ).toBe( false );
		expect( isStorageFormatDifferent( { type: 'taxonomy_advanced', field_type: 'checkbox_list' }, 'checkbox_list' ) ).toBe( true );
	} );

	it( 'treats sidebar with multiple as array', () => {
		expect( isStorageFormatDifferent( { type: 'sidebar', multiple: true, field_type: 'select' }, 'text' ) ).toBe( true );
		expect( isStorageFormatDifferent( { type: 'sidebar', field_type: 'select' }, 'text' ) ).toBe( false );
	} );
} );
