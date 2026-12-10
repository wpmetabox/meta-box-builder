import { Button, Flex, Modal } from '@wordpress/components';
import { useEffect, useState } from '@wordpress/element';
import { __, sprintf } from '@wordpress/i18n';
import { isStorageFormatDifferent } from '../utils/storageFormat';
import { useToggle } from '../hooks/useToggle';
import DivRow from './DivRow';

const Select = ( {
	componentId,
	componentName,
	name,
	options,
	defaultValue,
	onChange,
	placeholder,
	updateField,
	field,
	...rest
} ) => {
	const toggle = useToggle( componentId );
	const isTypeControl = componentName === 'type';

	const [ value, setValue ] = useState( defaultValue || '' );
	const [ pendingType, setPendingType ] = useState( null );

	// Sync when field.type changes from outside (duplicate, undo, etc.)
	useEffect( () => {
		if ( isTypeControl ) {
			setValue( defaultValue || '' );
		}
	}, [ isTypeControl, defaultValue ] );

	const applyTypeChange = ( newType ) => {
		setValue( newType );
		toggle();
		onChange && onChange( { target: { value: newType } } );
		updateField( name, newType );
	};

	const handleChange = e => {
		const newValue = e.target.value;

		if ( !isTypeControl ) {
			toggle();
			onChange && onChange( e );
			updateField( name, newValue );
			return;
		}

		const currentType = field?.type || defaultValue || '';

		if ( isStorageFormatDifferent( currentType, newValue ) ) {
			setPendingType( newValue );
			// Keep select on current type until user confirms
			e.target.value = currentType;
			return;
		}

		applyTypeChange( newValue );
	};

	const confirmTypeChange = () => {
		if ( pendingType ) {
			applyTypeChange( pendingType );
		}
		setPendingType( null );
	};

	const cancelTypeChange = () => {
		setPendingType( null );
	};

	// Check if options are grouped (have nested objects)
	const isGrouped = options && typeof options === 'object' &&
		Object.values( options ).some( value => typeof value === 'object' && value !== null );

	const renderOptions = () => {
		if ( !isGrouped ) {
			// Regular flat options
			return Object.entries( options || {} ).map( ( [ optValue, label ] ) =>
				<option key={ optValue } value={ optValue }>{ label }</option>
			);
		}

		// Grouped options
		return Object.entries( options || {} ).map( ( [ groupKey, groupOptions ] ) => {
			if ( typeof groupOptions === 'object' && groupOptions !== null ) {
				return (
					<optgroup key={ groupKey } label={ groupKey }>
						{
							Object.entries( groupOptions ).map( ( [ optValue, label ] ) =>
								<option key={ optValue } value={ optValue }>{ label }</option>
							)
						}
					</optgroup>
				);
			}

			// Fallback for non-grouped items
			return <option key={ groupKey } value={ groupKey }>{ groupOptions }</option>;
		} );
	};

	const selectProps = isTypeControl
		? { value, onChange: handleChange }
		: { defaultValue, onChange: handleChange };

	return (
		<>
			<DivRow htmlFor={ componentId } { ...rest }>
				<select id={ componentId } { ...selectProps } required={ rest.required }>
					<option value="">{ placeholder }</option>
					{ renderOptions() }
				</select>
			</DivRow>

			{ pendingType && (
				<Modal
					title={ __( 'Change field type?', 'meta-box-builder' ) }
					onRequestClose={ cancelTypeChange }
					className="mbb-type-change-modal"
				>
					<p>
						{ sprintf(
							/* translators: 1: current field type, 2: new field type */
							__(
								'Changing from "%1$s" to "%2$s" may make existing field values unreadable or appear empty, because these types store data in different formats.',
								'meta-box-builder'
							),
							field?.type || defaultValue,
							pendingType
						) }
					</p>
					<p>
						{ __(
							'Existing data in the database is not deleted, but it may not display correctly with the new type.',
							'meta-box-builder'
						) }
					</p>
					<Flex justify="flex-end" gap={ 2 }>
						<Button variant="tertiary" onClick={ cancelTypeChange }>
							{ __( 'Cancel', 'meta-box-builder' ) }
						</Button>
						<Button variant="primary" onClick={ confirmTypeChange }>
							{ __( 'Change type', 'meta-box-builder' ) }
						</Button>
					</Flex>
				</Modal>
			) }
		</>
	);
};

export default Select;