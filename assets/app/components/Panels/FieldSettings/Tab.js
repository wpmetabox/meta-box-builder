import { lazy, Suspense, useMemo } from "@wordpress/element";
import dotProp from 'dot-prop';
import { bracketsToDots } from '../../../functions';

// Cache lazy components at module level to preserve identity across re-renders.
const lazyControlCache = new Map();
const getLazyControl = ( controlName, importFallback ) => {
	if ( !lazyControlCache.has( controlName ) ) {
		lazyControlCache.set( controlName, lazy( () => import( `../../../controls/${ controlName }` ).catch( importFallback ) ) );
	}
	return lazyControlCache.get( controlName );
};

/**
 * Get parameters for a dynamic control.
 *
 * Returns array of:
 * - Lazy loaded control component
 * - Input name in format [name] or [name][subfield]
 * - Default value
 */
const getControlParams = ( control, objectValue, importFallback, checkNewField = false ) => {
	const Control = getLazyControl( control.name, importFallback );

	const name = dotProp.get( control.props, 'name', control.setting );

	// Convert name => [name], name[subfield] => [name][subfield].
	const input = name.replace( /^([^\[]+)/, '[$1]' );

	let defaultFallbackValue = control.defaultValue;
	if ( checkNewField && !dotProp.get( objectValue, '_new', false ) ) {
		defaultFallbackValue = getDefaultControlValue( control.name );
	}

	let key = bracketsToDots( name );
	let defaultValue = dotProp.get( objectValue, key, defaultFallbackValue );

	if ( control.name === 'CloneSettings' ) {
		defaultValue = getFieldValueForCombinedControl( objectValue, name, 'clone_settings', [ 'clone', 'sort_clone', 'clone_default', 'clone_empty_start', 'clone_as_multiple', 'min_clone', 'max_clone', 'add_button' ] );
	}
	if ( control.name === 'InputAttributes' ) {
		defaultValue = getFieldValueForCombinedControl( objectValue, name, 'input_attributes', [ 'disabled', 'readonly' ], false );
	}
	if ( control.name === 'InputGroup' ) {
		defaultValue = getFieldValueForCombinedControl( objectValue, name, control.setting, [ control.props.key1, control.props.key2 ], '' );
	}

	return [ Control, input, defaultValue ];
};

const getFieldValueForCombinedControl = ( objectValue, name, inputName, params, defaultFallbackValue ) => {
	let defaultValue = {};
	params.forEach( param => {
		const key = bracketsToDots( name.replace( inputName, param ) );
		defaultValue[ param ] = dotProp.get( objectValue, key, defaultFallbackValue );
	} );

	return defaultValue;
};

const getDefaultControlValue = name => {
	const defaultValues = {
		Checkbox: false,
		KeyValue: [],
		ReactSelect: [],
		IncludeExclude: [],
		ShowHide: [],
		ConditionalLogic: [],
		CustomTable: [],
		TextLimiter: [],
	};
	return defaultValues.hasOwnProperty( name ) ? defaultValues[ name ] : '';
};

const getControlSettings = control => {
	if ( control.name === 'CloneSettings' ) {
		return [ 'clone', 'sort_clone', 'clone_default', 'clone_empty_start', 'clone_as_multiple', 'min_clone', 'max_clone', 'add_button' ];
	}
	if ( control.name === 'InputAttributes' ) {
		return [ 'disabled', 'readonly' ];
	}
	if ( control.name === 'InputGroup' ) {
		return [ control.props.key1, control.props.key2 ];
	}
	if ( control.name === 'ItemTitle' ) {
		return [ 'item_title', 'model' ];
	}
	if ( control.name === 'ObjectStd' ) {
		return [ 'std', '_std_label', 'type', 'post_type', 'taxonomy', 'multiple', 'field_type' ];
  }
	if ( control.setting === 'type' ) {
		// The type change warning reads these settings.
		return [ 'type', 'multiple', 'field_type' ];
	}

	return [ control.setting ];
};

const getWatchedValue = ( field, control ) => {
	const settings = getControlSettings( control );
	return JSON.stringify( settings.map( setting => field[ setting ] ) );
};

// Separate component for individual control to ensure hooks are called consistently
const ControlItem = ( { control, field, parent, updateField } ) => {
	const watchValue = getWatchedValue( field, control );

	const memoizedControl = useMemo( () => {
		let [ Control, input, defaultValue ] = getControlParams( control, field, () => {}, true );

		// Safe fallback for specific types.
		if ( control.setting === 'type' ) {
			defaultValue = [ 'datetime-local', 'month', 'tel', 'week' ].includes( defaultValue ) ? 'text' : defaultValue;
		}

		let props = {
			componentName: control.setting,
			componentId: `fields-${ field._id }-${ control.setting }`,
			...control.props,
			name: `fields${ parent }[${ field._id }]${ input }`,
			defaultValue,
			field,
			updateField,
		};

		return <Control key={ props.componentId } { ...props } />;
	}, [ control, parent, watchValue ] ); // dependencies

	return (
		<Suspense fallback={ null }>
			{ memoizedControl }
		</Suspense>
	);
};

export default ( { controls, field, parent = '', updateField } ) => controls.map( control => (
	<ControlItem
		key={ control.setting }
		control={ control }
		field={ field }
		parent={ parent }
		updateField={ updateField }
	/>
) );
