import { MenuGroup, MenuItem } from '@wordpress/components';
import { __ } from '@wordpress/i18n';
import { copySmall, group, insertAfter, insertBefore } from '@wordpress/icons';
import { Path, SVG } from '@wordpress/primitives';
import useClipboard from '../hooks/useClipboard';
import getList, { copyField, takeFromClipboard } from '../list-functions';

const cut = (
	<SVG xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
		<Path d="M8.2 14.2a2.6 2.6 0 1 0 .1 5.2 2.6 2.6 0 0 0-.1-5.2Zm7.6 0a2.6 2.6 0 1 0 .1 5.2 2.6 2.6 0 0 0-.1-5.2Z" />
		<Path d="m9.3 15.3 8.4-9.7 1.4 1.2-8.4 9.7a3.7 3.7 0 0 0-1.4-1.2Zm5.5.2L6.8 5.6 5.4 6.8l8 9.9a3.7 3.7 0 0 0 1.4-1.2Z" />
	</SVG>
);

const ClipboardMenuItems = ( { field, insertField, indexOf, onClose } ) => {
	const canPaste = useClipboard( state => !!state.field );

	const index = () => indexOf( field._id );

	const run = callback => () => {
		onClose();
		callback();
	};

	const copyTo = mode => run( () => {
		copyField( field, mode );
		window.mbbShowNotification( mode === 'cut'
			? __( 'Cut. Paste it in another field group, then save this one. Saved data is kept, but this field group will no longer have the field.', 'meta-box-builder' )
			: __( 'Copied.', 'meta-box-builder' )
		);
	} );

	return (
		<>
			<MenuGroup>
				<MenuItem icon={ copySmall } onClick={ copyTo( 'copy' ) }>
					{ __( 'Copy field', 'meta-box-builder' ) }
				</MenuItem>
				<MenuItem icon={ cut } onClick={ copyTo( 'cut' ) }>
					{ __( 'Cut field', 'meta-box-builder' ) }
				</MenuItem>
			</MenuGroup>
			{
				canPaste &&
				<MenuGroup>
					<MenuItem icon={ insertBefore } onClick={ run( () => insertField( takeFromClipboard(), index() ) ) }>
						{ __( 'Paste field before', 'meta-box-builder' ) }
					</MenuItem>
					<MenuItem icon={ insertAfter } onClick={ run( () => insertField( takeFromClipboard(), index() + 1 ) ) }>
						{ __( 'Paste field after', 'meta-box-builder' ) }
					</MenuItem>
					{
						field.type === 'group' &&
						<MenuItem icon={ group } onClick={ run( () => getList( field._id ).getState().insertField( takeFromClipboard() ) ) }>
							{ __( 'Paste as sub-field', 'meta-box-builder' ) }
						</MenuItem>
					}
				</MenuGroup>
			}
		</>
	);
};

export default ClipboardMenuItems;
