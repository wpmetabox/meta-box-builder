import { __, sprintf } from '@wordpress/i18n';
import { useToggle } from '../hooks/useToggle';
import { isStorageFormatDifferent } from '../utils/storageFormat';
import DivRow from './DivRow';

const Select = ( { componentId, componentName, name, options, defaultValue, onChange, placeholder, updateField, field, ...rest } ) => {
	const toggle = useToggle( componentId );

	const handleChange = e => {
		if (
			componentName === 'type'
			&& isStorageFormatDifferent( field, e.target.value )
			&& ! confirm( sprintf(
				/* translators: 1: current field type, 2: new field type */
				__( 'Changing from "%1$s" to "%2$s" may make existing field values unreadable or appear empty, because these types store data in different formats. Existing data in the database is not deleted. Continue?', 'meta-box-builder' ),
				field.type,
				e.target.value
			) )
		) {
			e.target.value = defaultValue;
			return;
		}

		toggle();
		onChange && onChange( e );
		updateField( name, e.target.value );
	};

	// Check if options are grouped (have nested objects)
	const isGrouped = options && typeof options === 'object' &&
		Object.values( options ).some( value => typeof value === 'object' && value !== null );

	const renderOptions = () => {
		if ( !isGrouped ) {
			// Regular flat options
			return Object.entries( options || {} ).map( ( [ value, label ] ) =>
				<option key={ value } value={ value }>{ label }</option>
			);
		}

		// Grouped options
		return Object.entries( options || {} ).map( ( [ groupKey, groupOptions ] ) => {
			if ( typeof groupOptions === 'object' && groupOptions !== null ) {
				return (
					<optgroup key={ groupKey } label={ groupKey }>
						{
							Object.entries( groupOptions ).map( ( [ value, label ] ) =>
								<option key={ value } value={ value }>{ label }</option>
							)
						}
					</optgroup>
				);
			}
			// Fallback for non-grouped items
			return <option key={ groupKey } value={ groupKey }>{ groupOptions }</option>;
		} );
	};

	return <DivRow htmlFor={ componentId } { ...rest }>
		<select id={ componentId } defaultValue={ defaultValue } onChange={ handleChange } required={ rest.required }>
			<option value="">{ placeholder }</option>
			{ renderOptions() }
		</select>
	</DivRow>;
};

export default Select;