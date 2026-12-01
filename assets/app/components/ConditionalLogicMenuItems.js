import { MenuGroup, MenuItem } from '@wordpress/components';
import { __ } from '@wordpress/i18n';
import { copySmall, pages } from '@wordpress/icons';
import { maybeArrayToObject, uniqid } from '../functions';
import useAllFields from '../hooks/useAllFields';
import useClipboard from '../hooks/useClipboard';
import useSettings from '../hooks/useSettings';

// Same field types as in src/Extensions/ConditionalLogic.php.
export const canHaveConditionalLogic = field => MbbApp.extensions.conditionalLogic && ![ 'hidden', 'tab' ].includes( field.type );

const hasRules = when => Object.values( maybeArrayToObject( when, 'id' ) ).some( rule => rule.name );

const ConditionalLogicMenuItems = ( { field, updateField, onClose } ) => {
	const pasted = useClipboard( state => state.conditional_logic );
	const fields = useAllFields();
	const { getPrefix } = useSettings();
	const canCopy = hasRules( field.conditional_logic?.when );
	const canPaste = hasRules( pasted?.value?.when );

	const copyLogic = () => {
		onClose();
		useClipboard.getState().copyConditionalLogic( {
			prefix: getPrefix() || '',
			fieldIds: fields.map( item => item.id ).filter( Boolean ),
			value: field.conditional_logic,
		} );
		window.mbbShowNotification( __( 'Copied.', 'meta-box-builder' ) );
	};

	const pasteLogic = () => {
		onClose();
		const sourcePrefix = pasted.prefix || '';
		const prefix = getPrefix() || '';
		const fieldIds = pasted.fieldIds || [];
		const next = { ...pasted.value };
		const when = maybeArrayToObject( next.when, 'id' );

		// New ids so uncontrolled inputs remount with the pasted values.
		// Only source-group field IDs take a prefix, even when the ID already starts with the destination prefix.
		const fieldName = name => {
			if ( sourcePrefix ) {
				const bare = name?.startsWith( sourcePrefix ) ? name.slice( sourcePrefix.length ) : '';
				return bare && fieldIds.includes( bare ) ? `${ prefix }${ bare }` : name;
			}
			return fieldIds.includes( name ) ? `${ prefix }${ name }` : name;
		};
		next.when = Object.fromEntries( Object.values( when ).map( rule => {
			const id = uniqid();
			return [ id, { ...rule, id, name: fieldName( rule.name ) } ];
		} ) );

		updateField( field._id, 'conditional_logic', next );
		window.mbbShowNotification( __( 'Pasted.', 'meta-box-builder' ) );
	};

	return (
		<MenuGroup>
			<MenuItem icon={ copySmall } disabled={ !canCopy } onClick={ copyLogic }>
				{ __( 'Copy conditional logic', 'meta-box-builder' ) }
			</MenuItem>
			<MenuItem icon={ pages } disabled={ !canPaste } onClick={ pasteLogic }>
				{ __( 'Paste conditional logic', 'meta-box-builder' ) }
			</MenuItem>
		</MenuGroup>
	);
};

export default ConditionalLogicMenuItems;
